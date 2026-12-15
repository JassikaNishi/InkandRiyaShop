
const express = require("express");
const pool = require("../config/db");
const adminAuth = require("../middleware/adminAuth");
const productUpload = require("../middleware/productUpload");
const cloudinary = require("../config/cloudinary");

const router = express.Router();

router.use(adminAuth);
// Upload Journal cover image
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

// Get all articles, including drafts
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT *
       FROM journal_articles
       ORDER BY created_at DESC`
    );

    res.json({ articles: result.rows });
  } catch (error) {
    console.error("Admin journal fetch error:", error);
    res.status(500).json({ message: "Unable to fetch articles" });
  }
});

// Create article
router.post("/", async (req, res) => {
  try {
    const {
      title, slug, excerpt, content,
      preview_content, cover_image, is_premium
    } = req.body;

    if (!title?.trim() || !slug?.trim() || !content?.trim()) {
      return res.status(400).json({
        message: "Title, slug and content are required."
      });
    }

    const result = await pool.query(
      `INSERT INTO journal_articles
       (title, slug, excerpt, content, preview_content,
        cover_image, is_premium, is_published)
       VALUES ($1,$2,$3,$4,$5,$6,$7,FALSE)
       RETURNING *`,
      [
        title.trim(),
        slug.trim(),
        excerpt || null,
        content,
        preview_content || null,
        cover_image || null,
        is_premium === true
      ]
    );

    res.status(201).json({
      message: "Article created successfully.",
      article: result.rows[0]
    });
  } catch (error) {
    console.error("Article creation error:", error);

    if (error.code === "23505") {
      return res.status(409).json({ message: "This slug already exists." });
    }

    res.status(500).json({ message: "Unable to create article." });
  }
});

// Update article
router.put("/:id", async (req, res) => {
  try {
    const articleId = Number(req.params.id);
    const {
      title, slug, excerpt, content,
      preview_content, cover_image, is_premium
    } = req.body;

    if (!Number.isInteger(articleId) || articleId <= 0) {
      return res.status(400).json({ message: "Invalid article ID." });
    }

    if (!title?.trim() || !slug?.trim() || !content?.trim()) {
      return res.status(400).json({
        message: "Title, slug and content are required."
      });
    }

    const result = await pool.query(
      `UPDATE journal_articles
       SET title = $1,
           slug = $2,
           excerpt = $3,
           content = $4,
           preview_content = $5,
           cover_image = $6,
           is_premium = $7,
           updated_at = NOW()
       WHERE article_id = $8
       RETURNING *`,
      [
        title.trim(),
        slug.trim(),
        excerpt || null,
        content,
        preview_content || null,
        cover_image || null,
        is_premium === true,
        articleId
      ]
    );

    if (!result.rows.length) {
      return res.status(404).json({ message: "Article not found." });
    }

    res.json({
      message: "Article updated successfully.",
      article: result.rows[0]
    });
  } catch (error) {
    console.error("Article update error:", error);

    if (error.code === "23505") {
      return res.status(409).json({ message: "This slug already exists." });
    }

    res.status(500).json({ message: "Unable to update article." });
  }
});

// Publish or unpublish article
router.patch("/:id/status", async (req, res) => {
  try {
    const articleId = Number(req.params.id);
    const { is_published } = req.body;

    if (!Number.isInteger(articleId) || articleId <= 0 ||
        typeof is_published !== "boolean") {
      return res.status(400).json({ message: "Invalid request." });
    }

    const result = await pool.query(
      `UPDATE journal_articles
       SET is_published = $1,
           published_at = CASE
             WHEN $1 = TRUE THEN COALESCE(published_at, NOW())
             ELSE published_at
           END,
           updated_at = NOW()
       WHERE article_id = $2
       RETURNING *`,
      [is_published, articleId]
    );

    if (!result.rows.length) {
      return res.status(404).json({ message: "Article not found." });
    }

    res.json({
      message: is_published ? "Article published." : "Article unpublished.",
      article: result.rows[0]
    });
  } catch (error) {
    console.error("Article status error:", error);
    res.status(500).json({ message: "Unable to update article status." });
  }
});

// Delete article
router.delete("/:id", async (req, res) => {
  try {
    const articleId = Number(req.params.id);

    if (!Number.isInteger(articleId) || articleId <= 0) {
      return res.status(400).json({ message: "Invalid article ID." });
    }

    const result = await pool.query(
      `DELETE FROM journal_articles
       WHERE article_id = $1
       RETURNING article_id`,
      [articleId]
    );

    if (!result.rows.length) {
      return res.status(404).json({ message: "Article not found." });
    }

    res.json({ message: "Article deleted successfully." });
  } catch (error) {
    console.error("Article deletion error:", error);
    res.status(500).json({ message: "Unable to delete article." });
  }
});

module.exports = router;
