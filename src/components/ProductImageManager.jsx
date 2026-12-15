
import { useEffect, useState } from "react";

const API = "http://localhost:5000/api";

function ProductImageManager({ productId, onClose, onUpdate }) {
  const [images, setImages] = useState([]);
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const fetchImages = async () => {
    try {
      const response = await fetch(
        `${API}/admin/products/${productId}/images`,
        { credentials: "include" }
      );

      const data = await response.json();

      if (!response.ok) throw new Error(data.message);

      setImages(data.images || []);
    } catch (error) {
      setMessage(error.message || "Unable to load images.");
    }
  };

  useEffect(() => {
    fetchImages();
  }, [productId]);

  const handleFileChange = (e) => {
    const selected = Array.from(e.target.files || []);

    setFiles(selected);
    setPreviews(selected.map(file => URL.createObjectURL(file)));
  };

  const uploadImages = async () => {
    if (!files.length) {
      setMessage("Please select images first.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const formData = new FormData();

      files.forEach(file => formData.append("images", file));

      const response = await fetch(
        `${API}/admin/products/${productId}/images`,
        {
          method: "POST",
          credentials: "include",
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) throw new Error(data.message);

      setFiles([]);
      setPreviews([]);
      await fetchImages();
      onUpdate?.();
      setMessage("Images uploaded successfully.");
    } catch (error) {
      setMessage(error.message || "Upload failed.");
    } finally {
      setLoading(false);
    }
  };

  const deleteImage = async (imageId) => {
    if (!window.confirm("Delete this image permanently?")) return;

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(
        `${API}/admin/products/${productId}/images/${imageId}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) throw new Error(data.message);

      await fetchImages();
      onUpdate?.();
      setMessage("Image deleted successfully.");
    } catch (error) {
      setMessage(error.message || "Unable to delete image.");
    } finally {
      setLoading(false);
    }
  };

  const setPrimary = async (imageId) => {
    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(
        `${API}/admin/products/${productId}/images/${imageId}/primary`,
        {
          method: "PATCH",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) throw new Error(data.message);

      await fetchImages();
      onUpdate?.();
      setMessage("Primary image updated.");
    } catch (error) {
      setMessage(error.message || "Unable to update primary image.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-form">
      <div className="admin-product-heading">
        <h3>Product Images</h3>
        <button
          type="button"
          className="admin-secondary-button"
          onClick={onClose}
        >
          Close
        </button>
      </div>

      {message && <p className="admin-message">{message}</p>}

      <div className="admin-image-gallery">
        {images.map(image => (
          <div className="admin-image-card" key={image.image_id}>
            <img src={image.image_url} alt="Product" />

            {image.is_primary && (
              <span className="admin-primary-label">Primary</span>
            )}

            <div className="admin-image-card-actions">
              {!image.is_primary && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => setPrimary(image.image_id)}
                >
                  Set Primary
                </button>
              )}

              <button
                type="button"
                className="admin-delete-button"
                disabled={loading}
                onClick={() => deleteImage(image.image_id)}
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      <label>Upload new images</label>

      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        onChange={handleFileChange}
      />

      <div className="admin-image-gallery">
        {previews.map((preview, index) => (
          <img
            key={index}
            className="admin-upload-preview"
            src={preview}
            alt={`Preview ${index + 1}`}
          />
        ))}
      </div>

      <button
        type="button"
        className="admin-primary-button"
        disabled={loading || files.length === 0}
        onClick={uploadImages}
      >
        {loading ? "Please wait..." : "Upload Images"}
      </button>
    </div>
  );
}

export default ProductImageManager;
