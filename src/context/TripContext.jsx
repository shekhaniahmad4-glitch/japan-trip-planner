import { createContext, useContext, useState } from 'react'

const TripContext = createContext(null)

export function TripProvider({ children }) {
  const [tripData, setTripData] = useState({
    duration: null,         // '1day' | '2days' | '3days' | '1week' | '2weeks' | '1month' | 'custom'
    customDays: 5,          // number of days when duration === 'custom'
    customNights: 4,        // number of nights when duration === 'custom'
    destinations: ['all'],  // array of up to 3 place IDs or ['all']
    destination: 'all',     // backward compatibility
    interests: [],          // array of interest keys
    travelStyle: null,   // 'budget' | 'midrange' | 'luxury'
    groupType: null,     // 'solo' | 'couple' | 'family' | 'group'
  })

  const [itinerary, setItinerary] = useState(null)

  const updateTrip = (updates) => {
    setTripData(prev => ({ ...prev, ...updates }))
  }

  const clearItinerary = () => setItinerary(null)

  return (
    <TripContext.Provider value={{ tripData, updateTrip, itinerary, setItinerary, clearItinerary }}>
      {children}
    </TripContext.Provider>
  )
}

export function useTrip() {
  const ctx = useContext(TripContext)
  if (!ctx) throw new Error('useTrip must be used within TripProvider')
  return ctx
}

