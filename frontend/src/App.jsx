import { useState } from 'react'
import './App.css'

const API_URL = "http://localhost:7071/api"; // Intercept local func start
// const API_URL = "https://func-nutrisolver-dev.azurewebsites.net/api";

// --- CONFIG: Human-Readable Labels ---
const SLOT_LABELS = {
  "BASE": "Foundation (Carb)",
  "ANCHOR": "Protein Source",
  "SIDE": "Veggie / Color",
  "BOOSTER": "Flavor / Fat"
};

function App() {
  const [calories, setCalories] = useState(600);
  const [protein, setProtein] = useState(30);
  const [fat, setFat] = useState(20);
  const [isVegan, setIsVegan] = useState(true);
  // --- Profile Mode State ---
  const [useProfile, setUseProfile] = useState(false); // Toggle switch
  const [profile, setProfile] = useState({
    weight: 180, // lbs
    height: 180, // cm
    age: 30,
    gender: 'male',
    activity: 1.55, // Moderate Exercise
    meals: 3,
    remaining_meals: 3,      // <-- Ledger State
    consumed_calories: 0,    // <-- Ledger State
    consumed_protein: 0,     // <-- Ledger State
    consumed_fat: 0          // <-- Ledger State
  });

  const [locks, setLocks] = useState({
    BASE: null,
    ANCHOR: null,
    SIDE: null,
    BOOSTER: null
  });

  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Search State
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [activeSlot, setActiveSlot] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const copyDebugInfo = () => {
    const debugData = {
      mode: useProfile ? "Profile Mode" : "Manual Mode",
      profileLedger: profile,
      currentTargets: { calories, protein, fat, isVegan },
      solverOutput: plan ? {
        achieved: plan.achieved,
        meal: plan.meal.map(m => `${m.name} (${m.role}) - ${m.grams}g [P:${m.macros.protein} F:${m.macros.fat} C:${m.macros.carbs}]`)
      } : "No meal solved yet"
    };
    navigator.clipboard.writeText(JSON.stringify(debugData, null, 2));
    alert("Diagnostic Data Copied to Clipboard! Paste it to the AI.");
  };

  // Helper to calculate implied carbs for UI
  const getImpliedCarbs = () => {
    const cals = parseInt(calories) || 0;
    const p = parseInt(protein) || 0;
    const f = parseInt(fat) || 0;
    const remainder = cals - (p * 4) - (f * 9);
    return Math.max(0, Math.round(remainder / 4));
  };

  const handleSolve = async () => {
    setLoading(true);
    setError(null);
    setPlan(null);

    const lockedVars = {};
    Object.keys(locks).forEach(role => {
      if (locks[role]) lockedVars[role] = locks[role].id;
    });

    const payload = {
      target_calories: parseInt(calories),
      target_protein: parseInt(protein),
      target_fat: parseInt(fat),
      is_vegan: isVegan,
      locked_vars: lockedVars
    };

    try {
      const response = await fetch(`${API_URL}/solve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) throw new Error(`Server Error: ${response.statusText}`);
      const data = await response.json();
      setPlan(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (term) => {
    setSearchTerm(term);
    if (term.length < 2 && term !== "") return;

    setSearching(true);
    try {
      // Pass active slot internal name (e.g., BASE) to API
      const url = `${API_URL}/ingredients?role=${activeSlot}&search=${term}&vegan=${isVegan}`;
      const res = await fetch(url);
      const data = await res.json();
      setSearchResults(data);
    } catch (err) {
      console.error("Search failed", err);
    } finally {
      setSearching(false);
    }
  };

  const openSearch = (role) => {
    setActiveSlot(role);
    setSearchTerm("");
    setSearchResults([]);
    setIsSearchOpen(true);
    handleSearch("");
  };

  const selectIngredient = (ing) => {
    setLocks(prev => ({ ...prev, [activeSlot]: ing }));
    setIsSearchOpen(false);
  };

  const unlockSlot = (role) => {
    setLocks(prev => ({ ...prev, [role]: null }));
  };

  const handleCalculateProfile = async () => {
    setLoading(true);
    try {
      const payload = {
        weight: profile.weight / 2.20462, // Convert to KG
        height: profile.height,
        age: profile.age,
        gender: profile.gender,
        activity: parseFloat(profile.activity),
        meals: parseInt(profile.meals),
        remaining_meals: parseInt(profile.remaining_meals),
        consumed: {
          calories: parseInt(profile.consumed_calories) || 0,
          protein: parseInt(profile.consumed_protein) || 0,
          fat: parseInt(profile.consumed_fat) || 0
        }
      };

      const res = await fetch(`${API_URL}/calculate_profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) throw new Error("Calculation Failed");

      const data = await res.json();

      // Dynamically auto-fill constraints based on ledger math
      setCalories(data.per_meal_target.calories);
      setProtein(data.per_meal_target.protein);
      setFat(data.per_meal_target.fat);

      alert(`Ledger Synced! Next meal dynamically locked to ${data.per_meal_target.calories} kcal to enforce biological baseline.`);

    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <h1> NutriSolver <span style={{fontSize:'0.5em', color:'#aaa'}}>BETA</span></h1>

      {/* --- STACK GRID --- */}
      <div className="stack-grid">
        {["BASE", "ANCHOR", "SIDE", "BOOSTER"].map(role => (
          <div key={role} className={`slot-card ${locks[role] ? 'locked' : ''}`}>
            {/* Display Human Label */}
            <div className="slot-header">{SLOT_LABELS[role]}</div>

            <div className="slot-content">
              {locks[role] ? (
                <span>{locks[role].name}</span>
              ) : (
                <span style={{color: '#aaa', fontStyle: 'italic'}}>Auto-Optimize</span>
              )}
            </div>

            <div className="slot-actions">
              {locks[role] ? (
                <button className="btn-unlock" onClick={() => unlockSlot(role)}>
                  Unlock
                </button>
              ) : (
                <button className="btn-lock" onClick={() => openSearch(role)}>
                  Search & Lock
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* --- CONTROLS --- */}
      <div className="controls-bar" style={{flexDirection: 'column', gap: '15px'}}>

        {/* TOP ROW: Mode Toggle */}
        <div style={{display:'flex', gap:'20px', alignItems:'center', width:'100%', justifyContent:'center'}}>
           <label style={{fontWeight:'bold', color: useProfile ? '#ccc' : '#2ecc71'}}>
             <input type="radio" checked={!useProfile} onChange={() => setUseProfile(false)} /> Manual
           </label>
           <label style={{fontWeight:'bold', color: useProfile ? '#2ecc71' : '#ccc'}}>
             <input type="radio" checked={useProfile} onChange={() => setUseProfile(true)} /> Athlete Profile
           </label>
        </div>

        {/* PROFILE FORM */}
        {useProfile && (
          <div className="profile-form" style={{display:'flex', gap:'10px', flexWrap:'wrap', padding:'15px', background:'#f4f4f4', borderRadius:'8px', border:'1px solid #ddd', alignItems:'flex-end'}}>

             <div style={{display:'flex', flexDirection:'column'}}>
               <label style={{fontSize:'10px', fontWeight:'bold'}}>Weight (lbs)</label>
               <input type="number" value={profile.weight} onChange={e => setProfile({...profile, weight: e.target.value})} style={{width:'60px', padding:'5px'}} />
             </div>

             <div style={{display:'flex', flexDirection:'column'}}>
               <label style={{fontSize:'10px', fontWeight:'bold'}}>Height (cm)</label>
               <input type="number" value={profile.height} onChange={e => setProfile({...profile, height: e.target.value})} style={{width:'60px', padding:'5px'}} />
             </div>

             <div style={{display:'flex', flexDirection:'column'}}>
               <label style={{fontSize:'10px', fontWeight:'bold'}}>Age</label>
               <input type="number" value={profile.age} onChange={e => setProfile({...profile, age: e.target.value})} style={{width:'50px', padding:'5px'}} />
             </div>

             <div style={{display:'flex', flexDirection:'column'}}>
                <label style={{fontSize:'10px', fontWeight:'bold'}}>Meals/Day</label>
                <select value={profile.meals} onChange={e => setProfile({...profile, meals: e.target.value})} style={{padding:'5px'}}>
                  <option value="1">1 (OMAD)</option>
                  <option value="2">2</option>
                  <option value="3">3</option>
                  <option value="4">4</option>
                  <option value="5">5</option>
                </select>
             </div>

             <div style={{display:'flex', flexDirection:'column'}}>
               <label style={{fontSize:'10px', fontWeight:'bold'}}>Activity</label>
               <select value={profile.activity} onChange={e => setProfile({...profile, activity: e.target.value})} style={{padding:'5px'}}>
                 <option value="1.2">Sedentary</option>
                 <option value="1.375">Light Active</option>
                 <option value="1.55">Moderate</option>
                 <option value="1.725">Very Active</option>
                 <option value="1.9">Elite Athlete</option>
               </select>
             </div>

             {/* --- INTAKE TRACKING (DYNAMIC RECALCULATION) --- */}
             <div style={{width: '100%', borderTop: '1px solid #ccc', marginTop: '10px', paddingTop: '10px', display: 'flex', gap: '10px', flexWrap: 'wrap'}}>
               <div style={{width: '100%', fontSize: '12px', fontWeight: 'bold', color: '#555'}}>Today's Intake (So far):</div>

               <div style={{display:'flex', flexDirection:'column'}}>
                  <label style={{fontSize:'10px', fontWeight:'bold'}}>Meals Left Today</label>
                  <input type="number" value={profile.remaining_meals} onChange={e => setProfile({...profile, remaining_meals: e.target.value})} style={{width:'90px', padding:'5px'}} />
               </div>

               <div style={{display:'flex', flexDirection:'column'}}>
                 <label style={{fontSize:'10px', fontWeight:'bold'}}>Calories Eaten</label>
                 <input type="number" value={profile.consumed_calories} onChange={e => setProfile({...profile, consumed_calories: e.target.value})} style={{width:'80px', padding:'5px'}} />
               </div>

               <div style={{display:'flex', flexDirection:'column'}}>
                 <label style={{fontSize:'10px', fontWeight:'bold'}}>Protein Eaten (g)</label>
                 <input type="number" value={profile.consumed_protein} onChange={e => setProfile({...profile, consumed_protein: e.target.value})} style={{width:'80px', padding:'5px'}} />
               </div>

               <div style={{display:'flex', flexDirection:'column'}}>
                 <label style={{fontSize:'10px', fontWeight:'bold'}}>Fat Eaten (g)</label>
                 <input type="number" value={profile.consumed_fat} onChange={e => setProfile({...profile, consumed_fat: e.target.value})} style={{width:'70px', padding:'5px'}} />
               </div>
             </div>

             {/* Fixed Button Text (Removed Emoji) */}
             <button onClick={handleCalculateProfile} style={{background:'#2ecc71', color:'white', border:'none', cursor:'pointer', padding:'8px 15px', fontWeight:'bold', borderRadius:'4px', height:'35px'}}>
               Auto-Calc
             </button>
          </div>
        )}

        {/* MANUAL INPUTS & TARGETS */}
        <div className="control-group-row" style={{display:'flex', gap:'15px', justifyContent:'center', alignItems: 'flex-end'}}>
          <div className="control-group">
            <label>Cals:</label>
            <input type="number" value={calories} onChange={e => setCalories(e.target.value)} style={{width: '70px'}}/>
          </div>
          <div className="control-group">
            <label>Prot (g):</label>
            <input type="number" value={protein} onChange={e => setProtein(e.target.value)} style={{width: '60px'}}/>
          </div>
          <div className="control-group">
            <label>Fat (g):</label>
            <input type="number" value={fat} onChange={e => setFat(e.target.value)} style={{width: '60px'}}/>
          </div>
          <div className="control-group" style={{background: '#eee', padding: '5px 10px', borderRadius: '4px'}}>
            <label style={{color: '#666', fontSize: '12px'}}>Carbs (Auto):</label>
            <div style={{fontWeight: 'bold', fontSize: '16px', color: '#333'}}>{getImpliedCarbs()}g</div>
          </div>
          <div className="control-group">
            <label style={{cursor:'pointer', fontWeight: 'bold', color: isVegan ? '#2ecc71' : '#333'}}>
              <input type="checkbox" checked={isVegan} onChange={e => setIsVegan(e.target.checked)} />
              Vegan Only
            </label>
          </div>
        </div>
      </div>

      <button className="solve-btn" onClick={handleSolve} disabled={loading}>
        {loading ? "Optimizing Mathematics..." : "SOLVE MEAL"}
      </button>

      {/* --- RESULTS --- */}
      {error && <div style={{color: 'red', marginTop: '20px', textAlign: 'center'}}>{error}</div>}

      {plan && (
        <div className="results-card">
          <h2 style={{marginTop:0}}>Optimal Solution Found</h2>
          <div style={{display:'flex', gap:'20px', marginBottom:'20px', padding:'10px', background:'#f8f9fa', borderRadius:'8px', flexWrap:'wrap'}}>
             <div> <strong>{plan.achieved.calories}</strong> / {plan.targets.calories} kcal</div>
             <div> <strong>{plan.achieved.protein}g</strong> / {plan.targets.protein}g</div>
             <div> <strong>{plan.achieved.fat}g</strong> / {plan.targets.fat}g</div>
             {/* New Carbs Display */}
             <div> <strong>{plan.achieved.carbs}g</strong></div>
          </div>

          <ul style={{listStyle:'none', padding:0}}>
            {plan.meal.map((item, idx) => (
              <li key={idx} style={{padding:'15px', borderBottom:'1px solid #eee', display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                <div>
                  <div style={{fontWeight:'bold', fontSize:'1.1em'}}>{item.name}</div>
                  <div style={{fontSize:'0.85em', color:'#666'}}>
                    {/* Display Human Label in Results too */}
                    {SLOT_LABELS[item.role]} • {item.grams}g
                  </div>
                </div>
                <div style={{textAlign:'right', fontSize:'0.9em', color:'#444'}}>
                  P: {item.macros.protein}g | F: {item.macros.fat}g | C: {item.macros.carbs}g
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* --- MODAL --- */}
      {isSearchOpen && (
        <div className="modal-overlay" onClick={() => setIsSearchOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3>Select {SLOT_LABELS[activeSlot]}</h3>
            <input
              autoFocus
              className="search-input"
              placeholder={`Search ${SLOT_LABELS[activeSlot]}...`}
              value={searchTerm}
              onChange={e => handleSearch(e.target.value)}
            />

            <div className="results-list">
              {searching && <div style={{padding:'10px'}}>Searching...</div>}
              {searchResults.map(ing => (
                <div key={ing.id} className="result-item" onClick={() => selectIngredient(ing)}>
                  <strong>{ing.name}</strong>
                  <span style={{fontSize:'0.8em', color:'#666'}}>
                     {ing.macros.calories}kcal | {ing.macros.protein}p | {ing.macros.fat}f | {ing.macros.carbs || 0}c
                  </span>
                </div>
              ))}
              {searchResults.length === 0 && !searching && (
                <div style={{padding:'10px', color:'#999'}}>No ingredients found.</div>
              )}
            </div>

            <button onClick={() => setIsSearchOpen(false)} style={{marginTop:'15px', padding:'10px'}}>Cancel</button>
          </div>
        </div>
      )}

      {/* --- DIAGNOSTIC TELEMETRY --- */}
      <div style={{marginTop: '40px', borderTop: '1px solid #ddd', paddingTop: '20px', textAlign: 'center'}}>
        <button onClick={copyDebugInfo} style={{background: '#34495e', color: 'white', padding: '5px 10px', fontSize: '12px', borderRadius: '4px', border: 'none', cursor: 'pointer'}}>
          Copy Diagnostic Telemetry
        </button>
      </div>

    </div>
  )
}

export default App
