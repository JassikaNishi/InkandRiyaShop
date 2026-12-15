
import { createContext, useContext, useEffect, useState } from 'react'

const CustomerContext = createContext(null)

export function CustomerProvider({ children }) {
  const [customer, setCustomer] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)

  const checkSession = async () => {
    try {
      const response = await fetch(
        'http://localhost:5000/api/customer/auth/me',
        {
          method: 'GET',
          credentials: 'include',
        }
      )

      if (!response.ok) {
        setCustomer(null)
        return
      }

      const data = await response.json()
      setCustomer(data.customer || data)
    } catch (error) {
      console.error('Session check failed:', error)
      setCustomer(null)
    } finally {
      setAuthLoading(false)
    }
  }

  useEffect(() => {
    checkSession()
  }, [])

  const logout = async () => {
    try {
      const response = await fetch(
        'http://localhost:5000/api/customer/auth/logout',
        {
          method: 'POST',
          credentials: 'include',
        }
      )

      if (!response.ok) {
        throw new Error('Logout failed.')
      }

      setCustomer(null)
    } catch (error) {
      console.error(error)
      throw error
    }
  }

  return (
    <CustomerContext.Provider
      value={{
        customer,
        setCustomer,
        authLoading,
        checkSession,
        logout,
        isLoggedIn: Boolean(customer),
      }}
    >
      {children}
    </CustomerContext.Provider>
  )
}

export function useCustomer() {
  const context = useContext(CustomerContext)

  if (!context) {
    throw new Error('useCustomer must be used inside CustomerProvider')
  }

  return context
}
