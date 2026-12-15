const express = require("express");
const pool = require("../config/db");
const adminAuth = require("../middleware/adminAuth");
const productUpload = require("../middleware/productUpload");

const router = express.Router();
const cloudinary = require("../config/cloudinary");


// Protect every route in this file
router.use(adminAuth);

// Upload a Journal cover image
router.post(
  "/upload-cover",
  productUpload.array("images", 1),
  async (req, res) => {
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          message: "Please select a cover image."
        });
      }

      const file = req.files[0];

      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: "inkandriya/journal",
            resource_type: "image"
          },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        );

        stream.end(file.buffer);
      });

      res.status(201).json({
        message: "Journal cover uploaded successfully.",
        image_url: result.secure_url
      });
    } catch (error) {
      console.error("Journal cover upload error:", error);
      res.status(500).json({
        message: "Unable to upload Journal cover."
      });
    }
  }
);

// GET: View all products (including inactive products)
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        p.*,
        c.name AS collection,
cat.name AS category,
(
  SELECT pi.image_url
  FROM product_images pi
  WHERE pi.product_id = p.product_id
  ORDER BY pi.is_primary DESC, pi.display_order ASC
  LIMIT 1
) AS image_url
      FROM products p
      LEFT JOIN collections c
        ON p.collection_id = c.collection_id
      LEFT JOIN categories cat
        ON p.category_id = cat.category_id
      ORDER BY p.created_at DESC
    `);

    res.json({
      message: "Products fetched successfully",
      products: result.rows,
    });
  } catch (error) {
    console.error("Fetch products error:", error);
    res.status(500).json({ message: "Unable to fetch products" });
  }
});

// POST: Add a new product
router.post("/", async (req, res) => {
  try {
    const {
      name,
      description,
      collection_id,
      category_id,
      price,
      stock_quantity,
      sku,
    } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof sku !== "string" ||
      !sku.trim() ||
      price === undefined ||
      !Number.isFinite(Number(price)) ||
      Number(price) < 0 ||
      !Number.isInteger(Number(stock_quantity)) ||
      Number(stock_quantity) < 0
    ) {
      return res.status(400).json({
        message: "Please provide a valid name, SKU, price and stock quantity",
      });
    }

    const result = await pool.query(
      `INSERT INTO products
        (name, description, collection_id, category_id,
         price, stock_quantity, sku)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        name.trim(),
        description || null,
        collection_id || null,
        category_id || null,
        Number(price),
        Number(stock_quantity),
        sku.trim(),
      ],
    );

    res.status(201).json({
      message: "Product added successfully",
      product: result.rows[0],
    });
  } catch (error) {
    console.error("Add product error:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        message: "A product with this SKU already exists",
      });
    }

    if (error.code === "23503") {
      return res.status(400).json({
        message: "Invalid collection or category ID",
      });
    }

    res.status(500).json({ message: "Unable to add product" });
  }
});


// PUT: Edit product details
router.put("/:id", async (req, res) => {
  try {
    const productId = Number(req.params.id);
    const {
      name,
      description,
      collection_id,
      category_id,
      price,
      sku,
    } = req.body;

    if (
      !Number.isInteger(productId) ||
      productId <= 0 ||
      typeof name !== "string" ||
      !name.trim() ||
      typeof sku !== "string" ||
      !sku.trim() ||
      price === undefined ||
      !Number.isFinite(Number(price)) ||
      Number(price) < 0
    ) {
      return res.status(400).json({
        message: "Please provide valid product details",
      });
    }

    const result = await pool.query(
      `UPDATE products
       SET name = $1,
           description = $2,
           collection_id = $3,
           category_id = $4,
           price = $5,
           sku = $6,
           updated_at = CURRENT_TIMESTAMP
       WHERE product_id = $7
       RETURNING *`,
      [
        name.trim(),
        description || null,
        collection_id || null,
        category_id || null,
        Number(price),
        sku.trim(),
        productId,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json({
      message: "Product updated successfully",
      product: result.rows[0],
    });
  } catch (error) {
    console.error("Update product error:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        message: "A product with this SKU already exists",
      });
    }

    res.status(500).json({ message: "Unable to update product" });
  }
});

// PATCH: Activate or deactivate a product
router.patch("/:id/status", async (req, res) => {
  try {
    const productId = Number(req.params.id);
    const { is_active } = req.body;

    if (
      !Number.isInteger(productId) ||
      productId <= 0 ||
      typeof is_active !== "boolean"
    ) {
      return res.status(400).json({ message: "Invalid product status" });
    }

    const result = await pool.query(
      `UPDATE products
       SET is_active = $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE product_id = $2
       RETURNING product_id, name, is_active`,
      [is_active, productId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json({
      message: "Product status updated successfully",
      product: result.rows[0],
    });
  } catch (error) {
    console.error("Product status error:", error);
    res.status(500).json({ message: "Unable to update product status" });
  }
});

// GET: View images for a product
router.get("/:id/images", async (req, res) => {
  try {
    const productId = Number(req.params.id);

    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({ message: "Invalid product ID" });
    }

    const result = await pool.query(
      `SELECT * FROM product_images
       WHERE product_id = $1
       ORDER BY display_order ASC, image_id ASC`,
      [productId],
    );

    res.json({ images: result.rows });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to fetch product images" });
  }
});





// POST: Add an image to a product

router.post("/:id/images", productUpload.array("images", 10), async (req, res) => {
  try {
    const productId = req.params.id;

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: "Please select at least one image." });
    }

    const uploadedImages = [];

    for (const file of req.files) {
      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: "inkandriya/products",
            resource_type: "image",
          },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        );

        stream.end(file.buffer);
      });

      uploadedImages.push(result.secure_url);
    }

    const isPrimary = req.body.is_primary === "true";

    if (isPrimary) {
      await pool.query(
        "UPDATE product_images SET is_primary = false WHERE product_id = $1",
        [productId]
      );
    }

    const savedImages = [];

    for (let i = 0; i < uploadedImages.length; i++) {
      const result = await pool.query(
        `INSERT INTO product_images (product_id, image_url, is_primary)
         VALUES ($1, $2, $3)
         RETURNING *`,
        [productId, uploadedImages[i], isPrimary && i === 0]
      );

      savedImages.push(result.rows[0]);
    }

    res.status(201).json({
      message: "Images uploaded successfully.",
      images: savedImages,
    });
  } catch (error) {
    console.error("Cloudinary upload error:", error);
    res.status(500).json({ message: "Image upload failed." });
  }
});



// PATCH: Set an image as primary
router.patch("/:id/images/:imageId/primary", async (req, res) => {
  const productId = Number(req.params.id);
  const imageId = Number(req.params.imageId);

  if (
    !Number.isInteger(productId) || productId <= 0 ||
    !Number.isInteger(imageId) || imageId <= 0
  ) {
    return res.status(400).json({ message: "Invalid ID" });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const image = await client.query(
      `SELECT image_id FROM product_images
       WHERE image_id = $1 AND product_id = $2`,
      [imageId, productId]
    );

    if (!image.rows.length) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Image not found" });
    }

    await client.query(
      `UPDATE product_images SET is_primary = (image_id = $1)
       WHERE product_id = $2`,
      [imageId, productId]
    );

    await client.query("COMMIT");
    res.json({ message: "Primary image updated successfully" });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error(error);
    res.status(500).json({ message: "Unable to update primary image" });
  } finally {
    client.release();
  }
});


router.delete("/:id/images/:imageId", async (req, res) => {
  try {
    const productId = Number(req.params.id);
    const imageId = Number(req.params.imageId);

    if (
      !Number.isInteger(productId) || productId <= 0 ||
      !Number.isInteger(imageId) || imageId <= 0
    ) {
      return res.status(400).json({ message: "Invalid ID" });
    }

    const imageResult = await pool.query(
      `SELECT * FROM product_images
       WHERE image_id = $1 AND product_id = $2`,
      [imageId, productId]
    );

    if (imageResult.rows.length === 0) {
      return res.status(404).json({ message: "Image not found" });
    }

    const image = imageResult.rows[0];

    // Extract Cloudinary public ID from its secure URL
    const imageUrl = new URL(image.image_url);
    const uploadIndex = imageUrl.pathname.indexOf("/upload/");

    if (uploadIndex === -1) {
      return res.status(400).json({ message: "Invalid Cloudinary image URL" });
    }

    let publicId = imageUrl.pathname.substring(uploadIndex + 8);
    publicId = publicId.replace(/^v\d+\//, "");
    publicId = publicId.replace(/\.[^/.]+$/, "");

    const cloudinaryResult = await cloudinary.uploader.destroy(publicId);

    if (!["ok", "not found"].includes(cloudinaryResult.result)) {
      throw new Error("Cloudinary could not delete the image");
    }

    await pool.query(
      `DELETE FROM product_images
       WHERE image_id = $1 AND product_id = $2`,
      [imageId, productId]
    );

    // If the deleted image was primary, promote the next available image
    if (image.is_primary) {
      await pool.query(
        `UPDATE product_images
         SET is_primary = TRUE
         WHERE image_id = (
           SELECT image_id
           FROM product_images
           WHERE product_id = $1
           ORDER BY display_order ASC, image_id ASC
           LIMIT 1
         )`,
        [productId]
      );
    }

    res.json({ message: "Image deleted successfully" });
  } catch (error) {
    console.error("Image deletion error:", error);
    res.status(500).json({ message: "Unable to delete product image" });
  }
});

// POST: Update product inventory
router.post("/:id/inventory", async (req, res) => {
  const productId = Number(req.params.id);
  const { movement_type, quantity, reason } = req.body;

  if (
    !Number.isInteger(productId) ||
    productId <= 0 ||
    !["in", "out"].includes(movement_type) ||
    !Number.isInteger(quantity) ||
    quantity <= 0
  ) {
    return res.status(400).json({
      message: "Provide a valid product ID, movement type and quantity",
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Lock the product row to prevent conflicting stock updates
    const productResult = await client.query(
      `SELECT product_id, name, stock_quantity
       FROM products
       WHERE product_id = $1
       FOR UPDATE`,
      [productId],
    );

    if (productResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Product not found" });
    }

    const product = productResult.rows[0];

    const newStock =
      movement_type === "in"
        ? product.stock_quantity + quantity
        : product.stock_quantity - quantity;

    if (newStock < 0) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        message: "Insufficient stock",
        available_stock: product.stock_quantity,
      });
    }

    await client.query(
      `UPDATE products
       SET stock_quantity = $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE product_id = $2`,
      [newStock, productId],
    );

    await client.query(
      `INSERT INTO inventory_movements
       (product_id, movement_type, quantity, reason)
       VALUES ($1, $2, $3, $4)`,
      [productId, movement_type, quantity, reason || null],
    );

    await client.query("COMMIT");

    res.json({
      message: "Inventory updated successfully",
      product_id: productId,
      previous_stock: product.stock_quantity,
      current_stock: newStock,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Inventory update error:", error);
    res.status(500).json({ message: "Unable to update inventory" });
  } finally {
    client.release();
  }
});

// GET: View inventory movement history
router.get("/:id/inventory", async (req, res) => {
  try {
    const productId = Number(req.params.id);

    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({ message: "Invalid product ID" });
    }

    const result = await pool.query(
      `SELECT *
       FROM inventory_movements
       WHERE product_id = $1
       ORDER BY created_at DESC`,
      [productId],
    );

    res.json({ movements: result.rows });
  } catch (error) {
    console.error("Inventory history error:", error);
    res.status(500).json({
      message: "Unable to fetch inventory history",
    });
  }
});

module.exports = router;
