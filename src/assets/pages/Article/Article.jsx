import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useCustomer } from "../../../context/CustomerContext";
import "./Article.css";

const API = "http://localhost:5000/api";

function Article() {
  const { slug } = useParams();
  const { customer, authLoading } = useCustomer();

  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (authLoading) return;

    const fetchArticle = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `${API}/journal/${encodeURIComponent(slug)}`,
          { credentials: "include" },
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load article");
        }

        setArticle(data.article);
      } catch (err) {
        setError(err.message || "Something went wrong");
      } finally {
        setLoading(false);
      }
    };

    fetchArticle();
  }, [slug, customer, authLoading]);

  if (authLoading || loading) {
    return (
      <main className="article-page">
        <p>Loading story...</p>
      </main>
    );
  }

  if (error || !article) {
    return (
      <main className="article-not-found">
        <h1>{error || "Story not found."}</h1>
        <Link to="/journal">Return to Journal</Link>
      </main>
    );
  }

  const paragraphs = article.hasAccess
    ? article.content?.split(/\n\s*\n/).filter(Boolean) || []
    : article.preview_content
      ? [article.preview_content]
      : [];

  return (
    <main className="article-page">
      <Link to="/journal" className="article-back">
        ← Back to Journal
      </Link>

      <header className="article-header">
        <p className="article-category">
          {article.is_premium ? "PREMIUM STORY" : "THE INKANDRIYA JOURNAL"}
        </p>

        <h1>{article.title}</h1>
        <p className="article-excerpt">{article.excerpt}</p>

        <span className="article-date">
          {article.published_at
            ? new Date(article.published_at).toLocaleDateString("en-IN", {
                month: "long",
                year: "numeric",
              })
            : ""}
        </span>
      </header>

      {article.cover_image && (
        <div
          className="article-cover"
          style={{
            backgroundImage: `url("${article.cover_image}")`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
      )}

      <article className="article-body">
        {paragraphs.map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}

        {article.is_premium && !article.hasAccess && (
          <div className="article-locked">
            <div className="article-blurred">
              {[
                "A handwritten letter carries the presence of the person who wrote it. The words, pauses and little details create a connection that digital messages often struggle to reproduce.",
                "Perhaps that is why letters are saved in boxes, tucked into books and revisited years later. They preserve moments that might otherwise fade.",
                "The next time you have something meaningful to say, consider putting pen to paper. Sometimes the simplest gestures become the most treasured memories.",
              ].map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>

            <div className="article-lock-message">
              <span>✦ PREMIUM STORY</span>
              <h2>There's more to this story.</h2>
              <p>
                Become a premium member to unlock the complete article and enjoy
                exclusive journal reads.
              </p>

              <Link to="/journal#membership">Explore Membership</Link>
            </div>
          </div>
        )}
      </article>
    </main>
  );
}

export default Article;
