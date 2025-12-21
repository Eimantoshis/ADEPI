import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { Elements } from "@stripe/react-stripe-js"
import { loadStripe } from "@stripe/stripe-js"

// public stripe key
const stripePromise = loadStripe("pk_test_51SeJbuENLmdp4rCOI7lTNKNS2SyiO33wmuXVyjLIBEsBi63cmggi0shJO9VtvGlW4VcHpieTHWm2QU3QfALGynVy00XAsqSrzM");


createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Elements stripe={stripePromise}>
      <App />
    </Elements>  
  </StrictMode>,
)
