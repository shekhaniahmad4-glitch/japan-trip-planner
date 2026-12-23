import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowRight, ArrowLeft, Check, Sparkles, AlertCircle } from 'lucide-react'
import { useTrip } from '../context/TripContext'
import { generateItinerary } from '../lib/itinerary-engine'
import WizardProgress from '../components/WizardProgress'

// ── Step 1: Duration ──────────────────────────────────
const MIN_CUSTOM_DAYS = 1
const MAX_CUSTOM_DAYS = 60
const MIN_CUSTOM_NIGHTS = 0
const MAX_CUSTOM_NIGHTS = 60

const DURATIONS = [
  { id: '1day',   label: '1 Day',   sublabel: 'Express / Layover', emoji: '⚡', desc: 'Fast-paced highlights tour of must-see landmarks' },
  { id: '2days',  label: '2 Days',  sublabel: 'Weekend getaway', emoji: '🚅', desc: '48-hour action-packed city adventure' },
  { id: '3days',  label: '3 Days',  sublabel: 'Long weekend', emoji: '🗼', desc: 'Perfect taste of Japan\'s magic & vibrant culture' },
  { id: '1week',  label: '1 Week',  sublabel: 'Classic trip', emoji: '🌸', desc: 'Tokyo, Kyoto & Osaka — the golden triangle' },
  { id: '2weeks', label: '2 Weeks', sublabel: 'Grand journey', emoji: '🏯', desc: 'Add Hiroshima, Hakone & Nara for deep cultural immersion' },
  { id: '1month', label: '1 Month', sublabel: 'Epic adventure', emoji: '🗾', desc: 'Experience all of Japan — from Hokkaido snow to Okinawa beaches' },
]

// ── Step 2: Destination ───────────────────────────────
const DESTINATIONS = [
  { id: 'all',       label: 'Entire Japan (Let Planner Decide)', emoji: '✨', region: 'All Regions', desc: 'Auto-crafts the optimal multi-city route for your trip', isAll: true },
  { id: 'tokyo',     label: 'Tokyo & Kanto', emoji: '🗼', region: 'Kanto', desc: 'Shinjuku, Shibuya, Akihabara, Asakusa & Hakone (Mt. Fuji)' },
  { id: 'osaka',     label: 'Osaka (Kitchen of Japan)', emoji: '🦑', region: 'Kansai', desc: 'Dotonbori street food, Universal Studios & nightlife' },
  { id: 'kyoto',     label: 'Kyoto (Ancient Capital)', emoji: '⛩️', region: 'Kansai', desc: 'Fushimi Inari, Arashiyama Bamboo & Gion Geisha district' },
  { id: 'kansai',    label: 'Kansai Region', emoji: '🏯', region: 'Kansai', desc: 'Best of Osaka, Kyoto & Nara free-roaming deer park' },
  { id: 'sapporo',   label: 'Hokkaido & Sapporo', emoji: '❄️', region: 'Hokkaido', desc: 'Beer museum, Susukino ramen alleys & mountain scenery' },
  { id: 'okinawa',   label: 'Okinawa Tropical Islands', emoji: '🌊', region: 'Ryukyu', desc: 'White sand beaches, coral reef diving & castles' },
  { id: 'hiroshima', label: 'Hiroshima & Miyajima', emoji: '🕊️', region: 'Chugoku', desc: 'Peace Memorial, Floating Torii Gate & Okonomimura' },
  { id: 'fukuoka',   label: 'Fukuoka & Kyushu', emoji: '🍜', region: 'Kyushu', desc: 'Riverside Yatai food stalls, Hakata ramen & Dazaifu shrine' },
  { id: 'kanazawa',  label: 'Kanazawa & Central Japan', emoji: '🍵', region: 'Chubu', desc: 'Kenroku-en garden, samurai quarters & fresh seafood' },
]

// ── Step 3: Interests ─────────────────────────────────
const INTERESTS = [
  { id: 'history',     emoji: '🏯', label: 'History & Temples' },
  { id: 'food',        emoji: '🍜', label: 'Food & Street Food' },
  { id: 'nature',      emoji: '🌸', label: 'Nature & Gardens' },
  { id: 'anime',       emoji: '🎮', label: 'Anime & Pop Culture' },
  { id: 'shopping',    emoji: '🛍️', label: 'Shopping & Fashion' },
  { id: 'traditional', emoji: '🎌', label: 'Traditional Arts' },
  { id: 'hiking',      emoji: '🏔️', label: 'Hiking & Adventure' },
  { id: 'nightlife',   emoji: '🌃', label: 'Nightlife' },
  { id: 'wellness',    emoji: '♨️', label: 'Wellness & Onsen' },
  { id: 'technology',  emoji: '🤖', label: 'Technology' },
]

// ── Step 4: Travel Style ──────────────────────────────
const TRAVEL_STYLES = [
  { id: 'budget',   emoji: '🎒', label: 'Budget Explorer', desc: 'Hostels, convenience store meals, local transport', price: '₱3,000–4,500 / day (¥8k–12k)' },
  { id: 'midrange', emoji: '🏨', label: 'Comfortable Traveler', desc: 'Business hotels, local restaurants, JR Pass', price: '₱6,500–11,000 / day (¥18k–30k)' },
  { id: 'luxury',   emoji: '👑', label: 'Luxury Experience', desc: 'Ryokan stays, fine dining, private tours', price: '₱18,500+ / day (¥50k+)' },
]

const GROUP_TYPES = [
  { id: 'solo',   emoji: '🧳', label: 'Solo' },
  { id: 'couple', emoji: '💑', label: 'Couple' },
  { id: 'family', emoji: '👨‍👩‍👧', label: 'Family' },
  { id: 'group',  emoji: '👥', label: 'Group' },
]

const slideVariants = {
  enter: (dir) => ({ x: dir > 0 ? 60 : -60, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir) => ({ x: dir > 0 ? -60 : 60, opacity: 0 }),
}

export default function PlanPage() {
  const { tripData, updateTrip, setItinerary } = useTrip()
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [direction, setDirection] = useState(1)
  const [loading, setLoading] = useState(false)
  const [maxNotice, setMaxNotice] = useState(false)

  const selectedDests = Array.isArray(tripData.destinations) && tripData.destinations.length > 0
    ? tripData.destinations
    : (tripData.destination ? [tripData.destination] : ['all'])

  const isAllSelected = selectedDests.includes('all')

  const toggleDestination = (id) => {
    setMaxNotice(false)

    if (id === 'all') {
      updateTrip({ destinations: ['all'], destination: 'all' })
      return
    }

    // If currently "all", clicking a specific city replaces it with just that city
    if (isAllSelected) {
      updateTrip({ destinations: [id], destination: id })
      return
    }

    // If already selected, remove it
    if (selectedDests.includes(id)) {
      const next = selectedDests.filter(d => d !== id)
      const finalDests = next.length > 0 ? next : ['all']
      updateTrip({ destinations: finalDests, destination: finalDests[0] })
      return
    }

    // If not selected yet and under limit of 3
    if (selectedDests.length < 3) {
      const next = [...selectedDests, id]
      updateTrip({ destinations: next, destination: next[0] })
    } else {
      // Show notice that max 3 places reached
      setMaxNotice(true)
      setTimeout(() => setMaxNotice(false), 3000)
    }
  }

  const goTo = (nextStep) => {
    setDirection(nextStep > step ? 1 : -1)
    setStep(nextStep)
  }

  const isCustomDuration = tripData.duration === 'custom'
  const parsedCustomDays = Number(tripData.customDays)
  const parsedCustomNights = Number(tripData.customNights)
  const isCustomDaysValid =
    tripData.customDays !== '' &&
    tripData.customDays !== null &&
    tripData.customDays !== undefined &&
    Number.isInteger(parsedCustomDays) &&
    parsedCustomDays >= MIN_CUSTOM_DAYS &&
    parsedCustomDays <= MAX_CUSTOM_DAYS
  const isCustomNightsValid =
    tripData.customNights !== '' &&
    tripData.customNights !== null &&
    tripData.customNights !== undefined &&
    Number.isInteger(parsedCustomNights) &&
    parsedCustomNights >= MIN_CUSTOM_NIGHTS &&
    parsedCustomNights <= MAX_CUSTOM_NIGHTS

  const selectCustomDuration = () => {
    const nextDays = isCustomDaysValid ? parsedCustomDays : 5
    const nextNights = isCustomNightsValid ? parsedCustomNights : Math.max(0, nextDays - 1)
    updateTrip({ duration: 'custom', customDays: nextDays, customNights: nextNights })
  }

  const handleCustomDaysChange = (raw) => {
    if (raw === '') {
      updateTrip({ duration: 'custom', customDays: '' })
      return
    }
    const nextDays = Math.trunc(Number(raw))
    if (Number.isNaN(nextDays)) return
    const prevDays = isCustomDaysValid ? parsedCustomDays : null
    const prevNights = isCustomNightsValid ? parsedCustomNights : null
    // Keep nights synced to (days - 1) only if the user hasn't customized it away
    const shouldSyncNights = prevDays !== null && prevNights === Math.max(0, prevDays - 1)
    const updates = { duration: 'custom', customDays: nextDays }
    if (shouldSyncNights && nextDays >= MIN_CUSTOM_DAYS && nextDays <= MAX_CUSTOM_DAYS) {
      updates.customNights = Math.max(MIN_CUSTOM_NIGHTS, nextDays - 1)
    }
    updateTrip(updates)
  }

  const handleCustomNightsChange = (raw) => {
    if (raw === '') {
      updateTrip({ duration: 'custom', customNights: '' })
      return
    }
    const nextNights = Math.trunc(Number(raw))
    if (Number.isNaN(nextNights)) return
    updateTrip({ duration: 'custom', customNights: nextNights })
  }

  const stepCustomDays = (delta) => {
    const current = isCustomDaysValid ? parsedCustomDays : 5
    const next = Math.min(MAX_CUSTOM_DAYS, Math.max(MIN_CUSTOM_DAYS, current + delta))
    handleCustomDaysChange(String(next))
  }

  const stepCustomNights = (delta) => {
    const current = isCustomNightsValid ? parsedCustomNights : Math.max(0, (isCustomDaysValid ? parsedCustomDays : 5) - 1)
    const next = Math.min(MAX_CUSTOM_NIGHTS, Math.max(MIN_CUSTOM_NIGHTS, current + delta))
    handleCustomNightsChange(String(next))
  }

  const handleGenerate = () => {
    setLoading(true)
    setTimeout(() => {
      const result = generateItinerary({
        ...tripData,
        customDays: isCustomDuration && isCustomDaysValid ? parsedCustomDays : undefined,
        customNights: isCustomDuration && isCustomNightsValid ? parsedCustomNights : undefined,
        destinations: selectedDests,
        destination: selectedDests[0] || 'all',
      })
      setItinerary(result)
      navigate('/itinerary')
    }, 1000)
  }

  const canProceed1 = isCustomDuration
    ? isCustomDaysValid && isCustomNightsValid
    : !!tripData.duration
  const canProceed2 = selectedDests.length > 0
  const canProceed3 = tripData.interests.length > 0
  const canProceed4 = !!tripData.travelStyle && !!tripData.groupType

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen bg-cream pt-24 pb-16 px-4"
    >
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="font-serif text-3xl md:text-4xl font-bold text-indigo-950 mb-2">
            Plan Your Japan Trip
          </h1>
          <p className="text-gray-500">Customized itinerary crafted in seconds</p>
        </div>

        <WizardProgress currentStep={step} />

        {/* Step panels */}
        <div className="relative overflow-hidden min-h-[460px]">
          <AnimatePresence custom={direction} mode="wait">
            
            {/* ── STEP 1: DURATION ── */}
            {step === 1 && (
              <motion.div
                key="step1"
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.3 }}
              >
                <div className="text-center mb-6">
                  <h2 className="font-serif text-2xl font-semibold text-indigo-950 mb-1">How long is your trip?</h2>
                  <p className="text-gray-500 text-sm">Choose from a 1-day quick trip to a month-long grand voyage</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {DURATIONS.map(({ id, label, sublabel, emoji, desc }) => (
                    <button
                      key={id}
                      onClick={() => updateTrip({ duration: id })}
                      className={`text-left p-4 rounded-2xl border-2 transition-all duration-200 hover:scale-[1.02] ${
                        tripData.duration === id
                          ? 'border-pink-500 bg-pink-50 shadow-lg shadow-pink-100 ring-2 ring-pink-400'
                          : 'border-gray-200 bg-white hover:border-pink-200'
                      }`}
                    >
                      <div className="text-3xl mb-2">{emoji}</div>
                      <div className="font-bold text-indigo-900 text-base">{label}</div>
                      <div className="text-pink-600 text-xs font-semibold mb-1.5">{sublabel}</div>
                      <div className="text-gray-500 text-xs leading-relaxed">{desc}</div>
                    </button>
                  ))}

                  {/* Custom Days & Nights Option */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={selectCustomDuration}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        selectCustomDuration()
                      }
                    }}
                    className={`sm:col-span-2 lg:col-span-3 text-left p-4 rounded-2xl border-2 transition-all duration-200 cursor-pointer ${
                      isCustomDuration
                        ? 'border-pink-500 bg-pink-50 shadow-lg shadow-pink-100 ring-2 ring-pink-400'
                        : 'border-dashed border-gray-300 bg-white hover:border-pink-300 hover:bg-pink-50/30'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="text-3xl flex-shrink-0">📅</div>
                        <div>
                          <div className="font-bold text-indigo-900 text-base flex items-center gap-2">
                            Custom Duration
                            {isCustomDuration && isCustomDaysValid && isCustomNightsValid && (
                              <span className="text-xs font-semibold bg-pink-500 text-white px-2.5 py-0.5 rounded-full">
                                {parsedCustomDays} {parsedCustomDays === 1 ? 'Day' : 'Days'}, {parsedCustomNights} {parsedCustomNights === 1 ? 'Night' : 'Nights'}
                              </span>
                            )}
                          </div>
                          <div className="text-pink-600 text-xs font-semibold mb-0.5">Exact days & nights</div>
                          <div className="text-gray-500 text-xs leading-relaxed">
                            Enter your exact stay length and we&apos;ll automatically pace cities, activities, and hotel nights
                          </div>
                        </div>
                      </div>
                    </div>

                    <AnimatePresence initial={false}>
                      {isCustomDuration && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.2 }}
                          onClick={(e) => e.stopPropagation()}
                          onKeyDown={(e) => e.stopPropagation()}
                          className="overflow-hidden"
                        >
                          <div className="mt-4 pt-4 border-t border-pink-200/70 grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {/* Days Input */}
                            <div>
                              <label htmlFor="custom-days-input" className="block text-xs font-bold text-indigo-900 mb-1.5">
                                Days ({MIN_CUSTOM_DAYS}–{MAX_CUSTOM_DAYS})
                              </label>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => stepCustomDays(-1)}
                                  aria-label="Decrease days"
                                  className="w-10 h-10 rounded-xl bg-white border border-pink-200 text-indigo-900 font-bold text-lg hover:bg-pink-100 transition-colors flex-shrink-0"
                                >
                                  −
                                </button>
                                <input
                                  id="custom-days-input"
                                  type="number"
                                  inputMode="numeric"
                                  min={MIN_CUSTOM_DAYS}
                                  max={MAX_CUSTOM_DAYS}
                                  step={1}
                                  value={tripData.customDays ?? ''}
                                  onChange={(e) => handleCustomDaysChange(e.target.value)}
                                  className={`w-full h-10 px-3 text-center font-bold text-indigo-950 bg-white rounded-xl border-2 focus:outline-none ${
                                    isCustomDaysValid
                                      ? 'border-pink-200 focus:border-pink-500'
                                      : 'border-red-400 focus:border-red-500'
                                  }`}
                                />
                                <button
                                  type="button"
                                  onClick={() => stepCustomDays(1)}
                                  aria-label="Increase days"
                                  className="w-10 h-10 rounded-xl bg-white border border-pink-200 text-indigo-900 font-bold text-lg hover:bg-pink-100 transition-colors flex-shrink-0"
                                >
                                  +
                                </button>
                              </div>
                              {!isCustomDaysValid && (
                                <p className="text-[11px] text-red-600 mt-1">
                                  Enter a whole number between {MIN_CUSTOM_DAYS} and {MAX_CUSTOM_DAYS}.
                                </p>
                              )}
                            </div>

                            {/* Nights Input */}
                            <div>
                              <label htmlFor="custom-nights-input" className="block text-xs font-bold text-indigo-900 mb-1.5">
                                Nights ({MIN_CUSTOM_NIGHTS}–{MAX_CUSTOM_NIGHTS})
                              </label>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => stepCustomNights(-1)}
                                  aria-label="Decrease nights"
                                  className="w-10 h-10 rounded-xl bg-white border border-pink-200 text-indigo-900 font-bold text-lg hover:bg-pink-100 transition-colors flex-shrink-0"
                                >
                                  −
                                </button>
                                <input
                                  id="custom-nights-input"
                                  type="number"
                                  inputMode="numeric"
                                  min={MIN_CUSTOM_NIGHTS}
                                  max={MAX_CUSTOM_NIGHTS}
                                  step={1}
                                  value={tripData.customNights ?? ''}
                                  onChange={(e) => handleCustomNightsChange(e.target.value)}
                                  className={`w-full h-10 px-3 text-center font-bold text-indigo-950 bg-white rounded-xl border-2 focus:outline-none ${
                                    isCustomNightsValid
                                      ? 'border-pink-200 focus:border-pink-500'
                                      : 'border-red-400 focus:border-red-500'
                                  }`}
                                />
                                <button
                                  type="button"
                                  onClick={() => stepCustomNights(1)}
                                  aria-label="Increase nights"
                                  className="w-10 h-10 rounded-xl bg-white border border-pink-200 text-indigo-900 font-bold text-lg hover:bg-pink-100 transition-colors flex-shrink-0"
                                >
                                  +
                                </button>
                              </div>
                              {!isCustomNightsValid && (
                                <p className="text-[11px] text-red-600 mt-1">
                                  Enter a whole number between {MIN_CUSTOM_NIGHTS} and {MAX_CUSTOM_NIGHTS}.
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-600">
                            <span>
                              {isCustomDaysValid && isCustomNightsValid
                                ? `Hotel costs will be calculated for ${parsedCustomNights} ${parsedCustomNights === 1 ? 'night' : 'nights'}, with activities planned for ${parsedCustomDays} ${parsedCustomDays === 1 ? 'day' : 'days'}.`
                                : 'Set valid days and nights to continue.'}
                            </span>
                            {isCustomDaysValid && isCustomNightsValid && parsedCustomNights !== Math.max(0, parsedCustomDays - 1) && (
                              <button
                                type="button"
                                onClick={() => updateTrip({ customNights: Math.max(0, parsedCustomDays - 1) })}
                                className="text-pink-600 hover:text-pink-700 font-semibold underline"
                              >
                                Set to {Math.max(0, parsedCustomDays - 1)} {Math.max(0, parsedCustomDays - 1) === 1 ? 'night' : 'nights'}
                              </button>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ── STEP 2: DESTINATIONS (UP TO 3 OR ENTIRE JAPAN) ── */}
            {step === 2 && (
              <motion.div
                key="step2"
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.3 }}
              >
                <div className="text-center mb-4">
                  <h2 className="font-serif text-2xl font-semibold text-indigo-950 mb-1">Where do you want to go?</h2>
                  <p className="text-gray-500 text-sm">
                    Select <strong>up to 3 places</strong> for your journey, or choose <strong>Entire Japan</strong>
                  </p>
                </div>

                {/* Selection Counter Bar */}
                <div className="flex items-center justify-between bg-white px-4 py-2.5 rounded-2xl shadow-sm border border-gray-100 mb-4">
                  <div className="flex items-center gap-2">
                    {isAllSelected ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 bg-amber-50 px-3 py-1 rounded-full border border-amber-200">
                        <Sparkles size={13} className="text-amber-500" /> Entire Japan selected (Planner will route automatically)
                      </span>
                    ) : (
                      <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full border ${
                        selectedDests.length === 3
                          ? 'text-pink-700 bg-pink-50 border-pink-200'
                          : 'text-indigo-700 bg-indigo-50 border-indigo-200'
                      }`}>
                        <Check size={13} /> {selectedDests.length} of 3 places selected
                      </span>
                    )}
                  </div>
                  
                  {!isAllSelected && (
                    <button
                      onClick={() => toggleDestination('all')}
                      className="text-xs text-pink-600 hover:text-pink-700 font-medium underline"
                    >
                      Switch to Entire Japan
                    </button>
                  )}
                </div>

                {/* Notice if 3 reached */}
                {maxNotice && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center gap-2 bg-pink-50 border border-pink-300 text-pink-700 text-xs px-3.5 py-2 rounded-xl mb-3"
                  >
                    <AlertCircle size={14} className="flex-shrink-0" />
                    <span>You've selected the maximum of 3 places! Click a selected place to remove it first.</span>
                  </motion.div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[420px] overflow-y-auto pr-1">
                  {DESTINATIONS.map(({ id, label, emoji, desc, isAll }) => {
                    const isSelected = isAll ? isAllSelected : selectedDests.includes(id)
                    const selectedIndex = selectedDests.indexOf(id)

                    return (
                      <button
                        key={id}
                        onClick={() => toggleDestination(id)}
                        className={`text-left p-4 rounded-2xl border-2 transition-all duration-200 hover:scale-[1.01] flex items-start gap-3.5 relative ${
                          isAll && isSelected
                            ? 'border-amber-400 bg-amber-50/70 shadow-md ring-2 ring-amber-300'
                            : isAll
                            ? 'border-amber-200 bg-amber-50/30 hover:border-amber-300'
                            : isSelected
                            ? 'border-pink-500 bg-pink-50 shadow-md ring-2 ring-pink-400'
                            : selectedDests.length >= 3 && !isAll
                            ? 'border-gray-200 bg-gray-50/60 opacity-80 hover:border-gray-300'
                            : 'border-gray-200 bg-white hover:border-pink-200'
                        }`}
                      >
                        <span className="text-3xl flex-shrink-0 mt-0.5">{emoji}</span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-indigo-950 text-sm">{label}</span>
                            
                            {/* Selected Badge */}
                            {isSelected && (
                              <span className={`text-[11px] px-2 py-0.5 rounded-full font-bold flex-shrink-0 flex items-center gap-1 ${
                                isAll
                                  ? 'bg-amber-500 text-white shadow-sm'
                                  : 'bg-pink-500 text-white shadow-sm'
                              }`}>
                                <Check size={11} /> {isAll ? 'Auto' : `Place #${selectedIndex + 1}`}
                              </span>
                            )}
                          </div>
                          <p className="text-gray-500 text-xs mt-1 leading-relaxed">{desc}</p>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </motion.div>
            )}

            {/* ── STEP 3: INTERESTS ── */}
            {step === 3 && (
              <motion.div
                key="step3"
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.3 }}
              >
                <div className="text-center mb-6">
                  <h2 className="font-serif text-2xl font-semibold text-indigo-950 mb-1">What excites you?</h2>
                  <p className="text-gray-500 text-sm">Select all hobbies and activities you'd love to experience</p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {INTERESTS.map(({ id, emoji, label }) => {
                    const selected = tripData.interests.includes(id)
                    return (
                      <button
                        key={id}
                        onClick={() => {
                          const current = tripData.interests
                          updateTrip({
                            interests: selected
                              ? current.filter(i => i !== id)
                              : [...current, id],
                          })
                        }}
                        className={`interest-card ${selected ? 'selected' : 'unselected'}`}
                      >
                        <div className="text-2xl mb-1">{emoji}</div>
                        <div className="text-xs font-medium text-gray-700 leading-tight">{label}</div>
                      </button>
                    )
                  })}
                </div>
                {tripData.interests.length > 0 && (
                  <p className="text-center text-pink-600 text-sm mt-3 font-medium">
                    ✓ {tripData.interests.length} interest{tripData.interests.length > 1 ? 's' : ''} selected
                  </p>
                )}
              </motion.div>
            )}

            {/* ── STEP 4: TRAVEL STYLE & COMPANIONS ── */}
            {step === 4 && (
              <motion.div
                key="step4"
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.3 }}
              >
                <div className="text-center mb-6">
                  <h2 className="font-serif text-2xl font-semibold text-indigo-950 mb-1">Travel style & companions</h2>
                  <p className="text-gray-500 text-sm">Select your budget comfort tier and who is traveling</p>
                </div>

                {/* Travel style */}
                <div className="space-y-3 mb-6">
                  {TRAVEL_STYLES.map(({ id, emoji, label, desc, price }) => (
                    <button
                      key={id}
                      onClick={() => updateTrip({ travelStyle: id })}
                      className={`w-full text-left flex items-center gap-4 p-4 rounded-2xl border-2 transition-all duration-200 ${
                        tripData.travelStyle === id
                          ? 'border-pink-500 bg-pink-50 shadow-md ring-2 ring-pink-400'
                          : 'border-gray-200 bg-white hover:border-pink-200'
                      }`}
                    >
                      <span className="text-3xl">{emoji}</span>
                      <div className="flex-1">
                        <p className="font-bold text-indigo-900">{label}</p>
                        <p className="text-gray-500 text-xs">{desc}</p>
                      </div>
                      <span className={`text-xs font-semibold flex-shrink-0 ${
                        tripData.travelStyle === id ? 'text-pink-600' : 'text-gray-400'
                      }`}>{price}</span>
                    </button>
                  ))}
                </div>

                {/* Group type */}
                <div>
                  <p className="text-sm font-medium text-gray-600 mb-3 text-center">Who's traveling?</p>
                  <div className="grid grid-cols-4 gap-2">
                    {GROUP_TYPES.map(({ id, emoji, label }) => (
                      <button
                        key={id}
                        onClick={() => updateTrip({ groupType: id })}
                        className={`py-3 rounded-xl border-2 text-center transition-all duration-200 ${
                          tripData.groupType === id
                            ? 'border-pink-500 bg-pink-50 ring-2 ring-pink-400'
                            : 'border-gray-200 bg-white hover:border-pink-200'
                        }`}
                      >
                        <div className="text-xl">{emoji}</div>
                        <div className="text-xs text-gray-600 mt-1 font-medium">{label}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        </div>

        {/* Navigation buttons */}
        <div className="flex justify-between mt-8 gap-4">
          {step > 1 ? (
            <button
              onClick={() => goTo(step - 1)}
              className="btn-outline flex items-center gap-2"
            >
              <ArrowLeft size={16} /> Back
            </button>
          ) : (
            <div />
          )}

          {step < 4 ? (
            <button
              onClick={() => goTo(step + 1)}
              disabled={
                (step === 1 && !canProceed1) ||
                (step === 2 && !canProceed2) ||
                (step === 3 && !canProceed3)
              }
              className={`btn-primary flex items-center gap-2 ml-auto ${
                ((step === 1 && !canProceed1) || (step === 2 && !canProceed2) || (step === 3 && !canProceed3))
                  ? 'opacity-40 cursor-not-allowed hover:scale-100'
                  : ''
              }`}
            >
              Continue <ArrowRight size={16} />
            </button>
          ) : (
            <button
              onClick={handleGenerate}
              disabled={!canProceed4 || loading}
              className={`btn-primary flex items-center gap-2 ml-auto ${
                (!canProceed4 || loading) ? 'opacity-40 cursor-not-allowed hover:scale-100' : ''
              }`}
            >
              {loading ? (
                <>
                  <span className="animate-spin">⏳</span> Building your itinerary…
                </>
              ) : (
                <>🗾 Generate My Itinerary <ArrowRight size={16} /></>
              )}
            </button>
          )}
        </div>
      </div>
    </motion.div>
  )
}
