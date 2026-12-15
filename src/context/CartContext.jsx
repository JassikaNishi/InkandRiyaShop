
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from 'react'
import { useCustomer } from './CustomerContext'

const CartContext = createContext()

const API = 'http://localhost:5000/api'

function formatProduct(product) {
  return {
    ...product,
    id: product.id ?? product.product_id,
    type: product.type ?? product.category,
    price: Number(product.price),
  }
}

export function CartProvider({ children }) {
  const { customer, authLoading } = useCustomer()

  const [cartItems, setCartItems] = useState([])
  const [wishlistItems, setWishlistItems] = useState([])
  const [dataLoading, setDataLoading] = useState(false)

  const fetchCart = useCallback(async () => {
    const response = await fetch(`${API}/cart`, {
      credentials: 'include',
    })

    if (!response.ok) {
      throw new Error('Could not load cart')
    }

    const data = await response.json()
    setCartItems((data.items || []).map(formatProduct))
  }, [])

  const fetchWishlist = useCallback(async () => {
    const response = await fetch(`${API}/wishlist`, {
      credentials: 'include',
    })

    if (!response.ok) {
      throw new Error('Could not load wishlist')
    }

    const data = await response.json()
    setWishlistItems((data.items || []).map(formatProduct))
  }, [])

  // Load saved data when a customer logs in
  useEffect(() => {
    if (authLoading) return

    if (!customer) {
      setCartItems([])
      setWishlistItems([])
      return
    }

    const loadCustomerData = async () => {
      setDataLoading(true)

      try {
        await Promise.all([fetchCart(), fetchWishlist()])
      } catch (error) {
        console.error('Could not load customer shopping data:', error)
      } finally {
        setDataLoading(false)
      }
    }

    loadCustomerData()
  }, [customer, authLoading, fetchCart, fetchWishlist])

  const addToCart = async (product, quantity = 1) => {
    const item = formatProduct(product)

    if (customer) {
      const response = await fetch(`${API}/cart`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          productId: item.id,
          quantity,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not add product to cart')
      }

      await fetchCart()
      return
    }

    setCartItems((currentItems) => {
      const existing = currentItems.find((p) => p.id === item.id)

      if (existing) {
        return currentItems.map((p) =>
          p.id === item.id
            ? { ...p, quantity: p.quantity + quantity }
            : p
        )
      }

      return [...currentItems, { ...item, quantity }]
    })
  }

  const updateQuantity = async (id, quantity) => {
    const newQuantity = Math.max(1, Number(quantity))

    if (customer) {
      const response = await fetch(`${API}/cart/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ quantity: newQuantity }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not update quantity')
      }

      await fetchCart()
      return
    }

    setCartItems((items) =>
      items.map((item) =>
        item.id === id ? { ...item, quantity: newQuantity } : item
      )
    )
  }

  const removeFromCart = async (id) => {
    if (customer) {
      const response = await fetch(`${API}/cart/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      })

      if (!response.ok) {
        throw new Error('Could not remove product from cart')
      }
    }

    setCartItems((items) => items.filter((item) => item.id !== id))
  }

  const addToWishlist = async (product) => {
    const item = formatProduct(product)

    if (customer) {
      const response = await fetch(`${API}/wishlist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ productId: item.id }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not save product')
      }

      await fetchWishlist()
      return
    }

    setWishlistItems((items) =>
      items.some((p) => p.id === item.id) ? items : [...items, item]
    )
  }

  const removeFromWishlist = async (id) => {
    if (customer) {
      const response = await fetch(`${API}/wishlist/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      })

      if (!response.ok) {
        throw new Error('Could not remove product from wishlist')
      }
    }

    setWishlistItems((items) => items.filter((item) => item.id !== id))
  }

  const cartTotal = cartItems.reduce(
    (total, item) => total + Number(item.price) * item.quantity,
    0
  )

  return (
    <CartContext.Provider
      value={{
        cartItems,
        wishlistItems,
        addToCart,
        updateQuantity,
        removeFromCart,
        addToWishlist,
        removeFromWishlist,
        cartTotal,
        dataLoading,
        refreshCart: fetchCart,
        refreshWishlist: fetchWishlist,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  return useContext(CartContext)
}
