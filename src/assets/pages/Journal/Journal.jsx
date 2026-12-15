
import { useEffect, useState, useRef } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useCustomer } from '../../../context/CustomerContext'
import './Journal.css'

const API = 'http://localhost:5000/api'

function Journal() {
  const { customer, authLoading } = useCustomer()
  const navigate = useNavigate()
  const location = useLocation()

  const [articles, setArticles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [paymentLoading, setPaymentLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [membershipSuccess, setMembershipSuccess] = useState(false)
const [membership, setMembership] = useState(null)
const [membershipLoading, setMembershipLoading] = useState(true)
 const [deckExpanded, setDeckExpanded] = useState(false)


const articleTrackRef = useRef(null)
const [activeArticleIndex, setActiveArticleIndex] = useState(0)

const scrollToArticle = (index) => {
  const track = articleTrackRef.current
  const card = track?.children[index]

  if (card) {
    card.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'start'
    })
    setActiveArticleIndex(index)
  }
}

const handleArticleScroll = () => {
  const track = articleTrackRef.current
  if (!track) return

  const cards = Array.from(track.children)
  if (!cards.length) return

  const trackLeft = track.getBoundingClientRect().left
  let closestIndex = 0
  let closestDistance = Infinity

  cards.forEach((card, index) => {
    const distance = Math.abs(
      card.getBoundingClientRect().left - trackLeft
    )

    if (distance < closestDistance) {
      closestDistance = distance
      closestIndex = index
    }
  })

  setActiveArticleIndex(closestIndex)
}


useEffect(() => {
    const fetchArticles = async () => {
      try {
        const response = await fetch(`${API}/journal`)
        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Unable to load articles')
        }

        setArticles(data.articles || [])
      } catch (err) {
        setError(err.message || 'Something went wrong')
      } finally {
        setLoading(false)
      }
    }

    fetchArticles()
  }, [])

  useEffect(() => {
  if (authLoading) return

  const fetchMembership = async () => {
    if (!customer) {
      setMembership(null)
      setMembershipLoading(false)
      return
    }

    try {
      const response = await fetch(`${API}/subscriptions/status`, {
        credentials: 'include'
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to check membership')
      }

      setMembership(data.isSubscribed ? data.subscription : null)
    } catch (err) {
      console.error('Membership status error:', err)
    } finally {
      setMembershipLoading(false)
    }
  }

  fetchMembership()
}, [customer, authLoading])

  const handleMembership = async (plan) => {
    if (authLoading || paymentLoading) return

    if (!customer) {
      navigate('/login', {
        state: { from: location }
      })
      return
    }

    setPaymentLoading(true)
    setMessage('')

    try {
      if (!window.Razorpay) {
        throw new Error('Payment gateway could not load. Please refresh the page.')
      }

      // 1. Create membership payment
      const response = await fetch(`${API}/subscriptions/create`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ plan })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to start membership payment')
      }

      // 2. Open Razorpay Checkout
      const options = {
        key: data.key,
        amount: data.amount,
        currency: data.currency,
        name: 'InkAndRiyaShop',
        description: `${data.plan} Journal Membership`,
        order_id: data.razorpayOrderId,

        prefill: {
          name: customer.full_name || '',
          email: customer.email || ''
        },

        theme: {
          color: '#596b55'
        },

        handler: async function (paymentResponse) {
          try {
            // 3. Verify payment on backend
            const verifyResponse = await fetch(`${API}/subscriptions/verify`, {
              method: 'POST',
              credentials: 'include',
              headers: {
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({
                subscriptionId: data.subscriptionId,
                razorpay_order_id: paymentResponse.razorpay_order_id,
                razorpay_payment_id: paymentResponse.razorpay_payment_id,
                razorpay_signature: paymentResponse.razorpay_signature
              })
            })

            const verifyData = await verifyResponse.json()

            if (!verifyResponse.ok) {
              throw new Error(
                verifyData.message || 'Unable to verify membership payment'
              )
            }

           const statusResponse = await fetch(`${API}/subscriptions/status`, {
  credentials: 'include'
})

const statusData = await statusResponse.json()

if (!statusResponse.ok || !statusData.isSubscribed) {
  throw new Error('Payment received, but membership activation is pending.')
}

setMembership(statusData.subscription)
setMembershipSuccess(true)
setMessage('Your premium membership is now active!')
          } catch (err) {
            setMessage(
              err.message || 'Payment received, but membership confirmation is pending.'
            )
          } finally {
            setPaymentLoading(false)
          }
        },

        modal: {
          ondismiss: function () {
            setMessage('Payment window closed. Your membership is not active yet.')
            setPaymentLoading(false)
          }
        }
      }

      const razorpay = new window.Razorpay(options)
      razorpay.open()

    } catch (err) {
      setMessage(err.message || 'Something went wrong. Please try again.')
      setPaymentLoading(false)
    }
  }

  return (
    <main className="journal-page">
      
<section className="journal-hero">
  <p className="journal-eyebrow">THE JOURNAL</p>
</section>

<section className="journal-articles">
  <div className="journal-section-heading">
    <div>
      <span className="journal-eyebrow">A COLLECTION OF STORIES</span>
      <h2>Explore the latest</h2>
    </div>
    <span>{articles.length} Stories</span>
  </div>

  {loading ? (
    <p>Loading stories...</p>
  ) : error ? (
    <p role="alert">{error}</p>
  ) : articles.length === 0 ? (
    <p>No stories published yet. Check back soon!</p>
  ) : (
    <>
      <div
  className={`journal-carousel ${deckExpanded ? 'deck-expanded' : ''}`}
  onClick={() => {
    if (!deckExpanded) setDeckExpanded(true)
  }}
>
  <div
    className="journal-grid"
    ref={articleTrackRef}
    onScroll={handleArticleScroll}
  >
    {articles.map((article) => (
  <Link
    to={`/journal/${article.slug}`}
    className="journal-card"
    key={article.article_id}
    onClick={(e) => {
      if (!deckExpanded) {
        e.preventDefault()
        setDeckExpanded(true)
      }
    }}
  >
  <div
    className="journal-card-image"
    style={
      article.cover_image
        ? { backgroundImage: `url("${article.cover_image}")` }
        : {}
    }
  >
    <span className="journal-card-badge">
      {article.is_premium ? 'PREMIUM' : 'JOURNAL'}
    </span>

    <div className="journal-card-content">
      <h3>{article.title}</h3>
      <p>{article.excerpt}</p>
      <span>READ STORY ↗</span>
    </div>
  </div>
</Link>
    ))}
  </div>

  <button
    className="journal-arrow journal-arrow-left"
    type="button"
    aria-label="Previous story"
    onClick={() => scrollToArticle(Math.max(0, activeArticleIndex - 1))}
    disabled={activeArticleIndex === 0}
  >
    ‹
  </button>

  <button
    className="journal-arrow journal-arrow-right"
    type="button"
    aria-label="Next story"
    onClick={() =>
      scrollToArticle(Math.min(articles.length - 1, activeArticleIndex + 1))
    }
    disabled={activeArticleIndex === articles.length - 1}
  >
    ›
  </button>
</div>

<div className="journal-progress">
  <div
    className="journal-progress-bar"
    style={{
      width: `${articles.length ? 100 / articles.length : 0}%`,
      transform: `translateX(${activeArticleIndex * 100}%)`
    }}
  />
</div>

      
    </>
  )}
</section>


      <section className="journal-subscription" id="membership">
        <p className="journal-eyebrow">THE INKANDRIYA MEMBERSHIP</p>
        <h2>Some stories deserve a little more time.</h2>
        <p>
          Enjoy complete articles, exclusive reads and thoughtful
          stories with a premium membership.
        </p>

       {membershipLoading ? (
  <p>Checking membership...</p>
) : membership ? (
  <div className="membership-card membership-featured">
    <p>YOUR MEMBERSHIP</p>
    <h3>Premium Member ✦</h3>
    <p>Plan: {membership.plan_name}</p>
    <p>Status: Active</p>
    <p>
      Valid until:{' '}
      {membership.expires_at
        ? new Date(membership.expires_at).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
          })
        : 'No expiry date'}
    </p>
    <p>You have access to all premium Journal stories.</p>
  </div>
) : (
  <div className="membership-plans">
    <div className="membership-card">
      <p>MONTHLY</p>
      <h3>₹99 <span>/ month</span></h3>
      <ul>
        <li>Access to all premium articles</li>
        <li>Exclusive journal reads</li>
        <li>Cancel anytime</li>
      </ul>
      <button
        type="button"
        onClick={() => handleMembership('monthly')}
        disabled={paymentLoading || authLoading}
      >
        {paymentLoading ? 'Please wait...' : 'Choose Monthly'}
      </button>
    </div>

    <div className="membership-card membership-featured">
      <p>YEARLY</p>
      <h3>₹999 <span>/ year</span></h3>
      <ul>
        <li>Access to all premium articles</li>
        <li>Exclusive journal reads</li>
        <li>One year of uninterrupted access</li>
      </ul>
      <button
        type="button"
        onClick={() => handleMembership('yearly')}
        disabled={paymentLoading || authLoading}
      >
        {paymentLoading ? 'Please wait...' : 'Choose Yearly'}
      </button>
    </div>
  </div>
)}

        {message && <p role="status">{message}</p>}

        {membershipSuccess && (
          <p>
            <Link to="/journal">Explore your premium stories →</Link>
          </p>
        )}

        <p className="membership-note">
          Enjoy free article previews without a subscription.
        </p>
      </section>
    </main>
  )
}

export default Journal
