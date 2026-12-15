
import { useEffect, useState } from "react";

const API = "http://localhost:5000/api";

const emptyForm = {
  title: "",
  slug: "",
  excerpt: "",
  cover_image: "",
  preview_content: "",
  content: "",
  is_premium: false,
};

function AdminJournal() {
  const [articles, setArticles] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const fetchArticles = async () => {
    setLoading(true);

    try {
      const response = await fetch(`${API}/admin/journal`, {
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch articles");
      }

      setArticles(data.articles || []);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchArticles();
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleCoverChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setMessage("Please select a JPG, PNG or WEBP image.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage("Image size must be less than 5 MB.");
      e.target.value = "";
      return;
    }

    if (coverPreview.startsWith("blob:")) {
      URL.revokeObjectURL(coverPreview);
    }

    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
    setMessage("");
  };

  const openNewForm = () => {
    if (coverPreview.startsWith("blob:")) {
      URL.revokeObjectURL(coverPreview);
    }

    setForm(emptyForm);
    setCoverFile(null);
    setCoverPreview("");
    setEditingId(null);
    setShowForm(true);
    setMessage("");
  };

  const openEditForm = (article) => {
    if (coverPreview.startsWith("blob:")) {
      URL.revokeObjectURL(coverPreview);
    }

    setForm({
      title: article.title || "",
      slug: article.slug || "",
      excerpt: article.excerpt || "",
      cover_image: article.cover_image || "",
      preview_content: article.preview_content || "",
      content: article.content || "",
      is_premium: article.is_premium === true,
    });

    setCoverFile(null);
    setCoverPreview(article.cover_image || "");
    setEditingId(article.article_id);
    setShowForm(true);
    setMessage("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");

    try {
      let coverImage = form.cover_image;

      // Upload the selected image before saving the article
      if (coverFile) {
        const imageData = new FormData();
        imageData.append("images", coverFile);

        const uploadResponse = await fetch(
          `${API}/admin/journal/upload-cover`,
          {
            method: "POST",
            credentials: "include",
            body: imageData,
          }
        );

        const uploadResult = await uploadResponse.json();

        if (!uploadResponse.ok) {
          throw new Error(
            uploadResult.message || "Cover image upload failed."
          );
        }

        coverImage = uploadResult.image_url;
      }

      const articleData = {
        ...form,
        cover_image: coverImage,
      };

      const response = await fetch(
        editingId
          ? `${API}/admin/journal/${editingId}`
          : `${API}/admin/journal`,
        {
          method: editingId ? "PUT" : "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(articleData),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save article");
      }

      setMessage(data.message || "Article saved successfully.");

      if (coverPreview.startsWith("blob:")) {
        URL.revokeObjectURL(coverPreview);
      }

      setShowForm(false);
      setForm(emptyForm);
      setCoverFile(null);
      setCoverPreview("");
      setEditingId(null);

      await fetchArticles();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const togglePublish = async (article) => {
    try {
      const response = await fetch(
        `${API}/admin/journal/${article.article_id}/status`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            is_published: !article.is_published,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update article");
      }

      setMessage(data.message);
      await fetchArticles();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const deleteArticle = async (article) => {
    const confirmed = window.confirm(
      `Delete "${article.title}" permanently?`
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `${API}/admin/journal/${article.article_id}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete article");
      }

      setMessage(data.message);
      await fetchArticles();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const closeForm = () => {
    if (coverPreview.startsWith("blob:")) {
      URL.revokeObjectURL(coverPreview);
    }

    setShowForm(false);
    setCoverFile(null);
    setCoverPreview("");
  };

  return (
    <div className="admin-content">
      <div className="admin-product-heading">
        <p>Create and manage your Journal articles.</p>

        <button
          className="admin-primary-button"
          onClick={openNewForm}
        >
          + Add Article
        </button>
      </div>

      {message && <p className="admin-message">{message}</p>}

      {showForm && (
        <form className="admin-form" onSubmit={handleSubmit}>
          <h3>{editingId ? "Edit Article" : "Create Article"}</h3>

          <label>Title</label>
          <input
            name="title"
            value={form.title}
            onChange={handleChange}
            required
          />

          <label>Slug (URL name)</label>
          <input
            name="slug"
            value={form.slug}
            onChange={handleChange}
            placeholder="my-first-article"
            required
          />

          <label>Excerpt</label>
          <textarea
            name="excerpt"
            value={form.excerpt}
            onChange={handleChange}
          />

          <label>Article Cover Image</label>

          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleCoverChange}
          />

          <p style={{ fontSize: "12px", color: "#777", marginTop: "6px" }}>
            JPG, PNG or WEBP. Maximum 5 MB.
          </p>

          {coverPreview && (
            <div style={{ margin: "15px 0" }}>
              <img
                src={coverPreview}
                alt="Article cover preview"
                style={{
                  width: "100%",
                  maxWidth: "420px",
                  maxHeight: "240px",
                  objectFit: "cover",
                  borderRadius: "8px",
                }}
              />

              <button
                type="button"
                className="admin-secondary-button"
                style={{ display: "block", marginTop: "10px" }}
                onClick={() => {
                  if (coverPreview.startsWith("blob:")) {
                    URL.revokeObjectURL(coverPreview);
                  }

                  setCoverFile(null);
                  setCoverPreview("");
                  setForm((previous) => ({
                    ...previous,
                    cover_image: "",
                  }));
                }}
              >
                Remove Cover Image
              </button>
            </div>
          )}

          <label>Preview Content (for premium articles)</label>
          <textarea
            name="preview_content"
            rows="5"
            value={form.preview_content}
            onChange={handleChange}
          />

          <label>Full Article Content</label>
          <textarea
            name="content"
            rows="12"
            value={form.content}
            onChange={handleChange}
            required
          />

          <label>
            <input
              type="checkbox"
              name="is_premium"
              checked={form.is_premium}
              onChange={handleChange}
            />
            {" "}Premium article
          </label>

          <div className="admin-form-actions">
            <button
              type="submit"
              className="admin-primary-button"
              disabled={loading}
            >
              {loading
                ? "Saving..."
                : editingId
                  ? "Save Changes"
                  : "Create Article"}
            </button>

            <button
              type="button"
              className="admin-secondary-button"
              onClick={closeForm}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p>Loading articles...</p>
      ) : (
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Cover</th>
                <th>Title</th>
                <th>Type</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {articles.length === 0 ? (
                <tr>
                  <td colSpan="5">No articles created yet.</td>
                </tr>
              ) : (
                articles.map((article) => (
                  <tr key={article.article_id}>
                    <td>
                      {article.cover_image ? (
                        <img
                          src={article.cover_image}
                          alt={article.title}
                          style={{
                            width: "75px",
                            height: "55px",
                            objectFit: "cover",
                            borderRadius: "5px",
                          }}
                        />
                      ) : (
                        "No image"
                      )}
                    </td>

                    <td>{article.title}</td>

                    <td>
                      {article.is_premium ? "Premium" : "Free"}
                    </td>

                    <td>
                      {article.is_published ? "Published" : "Draft"}
                    </td>

                    <td>
                      <div className="admin-actions">
                        <button onClick={() => openEditForm(article)}>
                          Edit
                        </button>

                        <button onClick={() => togglePublish(article)}>
                          {article.is_published ? "Unpublish" : "Publish"}
                        </button>

                        <button onClick={() => deleteArticle(article)}>
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default AdminJournal;
