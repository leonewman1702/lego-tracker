import React, { useState, useCallback } from 'react';

const RB_KEY = process.env.REACT_APP_REBRICKABLE_KEY;
const BS_KEY = '3-fl3C-9pQX-cIg02';

function formatCurrency(n) {
  if (!n) return 'N/A';
  return '$' + parseFloat(n).toFixed(2);
}
function formatNumber(n) {
  if (!n) return '-';
  return parseInt(n).toLocaleString();
}

const COLORS = {
  red: '#D02B2B', black: '#1A1A1A', darkgray: '#2C2C2C',
  border: '#333', surface: '#242424', text: '#F0F0F0', muted: '#888',
  gold: '#F5C518', green: '#4CAF50', blue: '#2196F3', orange: '#FF9800'
};

const LEGO_THEMES = {
  'Star Wars': '#FFE81F', 'Technic': '#FF6B00', 'City': '#0078D4',
  'Creator': '#00A651', 'Architecture': '#8B8B8B', 'Harry Potter': '#7B2D8B',
  'Marvel': '#ED1D24', 'DC': '#0078F0', 'Ideas': '#00BCD4',
  'Speed Champions': '#FF4444', 'Botanical': '#4CAF50', 'Icons': '#F5C518'
};

function themeColor(theme) {
  if (!theme) return COLORS.gold;
  for (const [key, color] of Object.entries(LEGO_THEMES)) {
    if (theme.toLowerCase().includes(key.toLowerCase())) return color;
  }
  return COLORS.gold;
}

async function fetchThemeName(themeId) {
  try {
    const res = await fetch(
      'https://rebrickable.com/api/v3/lego/themes/' + themeId + '/',
      { headers: { Authorization: 'key ' + RB_KEY } }
    );
    if (!res.ok) return 'Unknown';
    const data = await res.json();
    let name = data.name;
    if (data.parent_id) {
      const pres = await fetch(
        'https://rebrickable.com/api/v3/lego/themes/' + data.parent_id + '/',
        { headers: { Authorization: 'key ' + RB_KEY } }
      );
      if (pres.ok) {
        const pdata = await pres.json();
        name = pdata.name;
      }
    }
    return name;
  } catch (e) {
    return 'Unknown';
  }
}

async function fetchSetData(setNum) {
  const id = setNum.includes('-') ? setNum : setNum + '-1';
  const bareNum = id.split('-')[0];

  const res = await fetch(
    'https://rebrickable.com/api/v3/lego/sets/' + id + '/',
    { headers: { Authorization: 'key ' + RB_KEY } }
  );

  if (!res.ok) throw new Error('Set not found');
  const setData = await res.json();

  const theme_name = await fetchThemeName(setData.theme_id);

  let retail_price = null;
  let age_range = null;
  let availability = null;

  try {
    const bricksetTarget = 'https://brickset.com/api/v3.asmx/getSets?apiKey=' + BS_KEY + '&userHash=&params=' + encodeURIComponent('{"setNumber":"' + bareNum + '-1"}');
    const proxyUrl = 'https://corsproxy.io/?' + encodeURIComponent(bricksetTarget);
    const bsRes = await fetch(proxyUrl);
    if (bsRes.ok) {
      const bsData = await bsRes.json();
      const bsSet = bsData && bsData.sets && bsData.sets[0];
      if (bsSet) {
        const usPrice = bsSet.LEGOCom && bsSet.LEGOCom.US && bsSet.LEGOCom.US.retailPrice;
        retail_price = usPrice || null;
        age_range = (bsSet.ageRange && bsSet.ageRange.min) ? bsSet.ageRange.min + '+' : null;
        availability = bsSet.availability || null;
      }
    }
  } catch (e) {

  }

  return Object.assign({}, setData, {
    theme_name: theme_name,
    retail_price: retail_price,
    age_range: age_range,
    availability: availability
  });
}

function StatBox({ label, value, color }) {
  return (
    <div style={{ background: COLORS.surface, border: '1px solid ' + COLORS.border, borderRadius: 10, padding: '12px 16px', textAlign: 'center', flex: 1, minWidth: 80 }}>
      <div style={{ fontSize: 18, fontWeight: 700, color: color || COLORS.gold }}>{value}</div>
      <div style={{ fontSize: 11, color: COLORS.muted, marginTop: 3, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</div>
    </div>
  );
}

function SetCard({ set, onRemove, onToggleOwned, onToggleWishlist }) {
  const tc = themeColor(set.theme_name);
  const beUrl = 'https://www.brickeconomy.com/set/' + set.set_num;
  return (
    <div style={{ background: COLORS.surface, border: '1px solid ' + COLORS.border, borderRadius: 14, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
      <div style={{ height: 4, background: tc }} />
      <div style={{ position: 'relative', background: '#1A1A1A', minHeight: 160, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {set.set_img_url
          ? <img src={set.set_img_url} alt={set.name} style={{ width: '100%', height: 160, objectFit: 'contain', padding: 8 }} />
          : <div style={{ fontSize: 48 }}>🧱</div>}
        <div style={{ position: 'absolute', top: 8, left: 8, display: 'flex', gap: 4 }}>
          {set.owned && <span style={{ background: COLORS.green, color: '#fff', fontSize: 10, padding: '2px 7px', borderRadius: 10, fontWeight: 600 }}>OWNED</span>}
          {set.wishlist && <span style={{ background: COLORS.orange, color: '#fff', fontSize: 10, padding: '2px 7px', borderRadius: 10, fontWeight: 600 }}>WISHLIST</span>}
        </div>
        <div style={{ position: 'absolute', top: 8, right: 8, background: 'rgba(0,0,0,0.7)', color: COLORS.muted, fontSize: 10, padding: '2px 7px', borderRadius: 6 }}>
          {'#' + set.set_num}
        </div>
      </div>
      <div style={{ padding: '12px 14px', flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: COLORS.text, lineHeight: 1.3 }}>{set.name}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span style={{ background: tc + '22', color: tc, fontSize: 11, padding: '2px 8px', borderRadius: 10, fontWeight: 500, border: '1px solid ' + tc + '44' }}>
            {set.theme_name || 'Unknown'}
          </span>
          <span style={{ color: COLORS.muted, fontSize: 12 }}>{set.year}</span>
          {set.age_range && <span style={{ color: COLORS.muted, fontSize: 12 }}>{'Ages ' + set.age_range}</span>}
        </div>
        {set.availability && <div style={{ fontSize: 11, color: COLORS.muted }}>{set.availability}</div>}
        <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
          <div style={{ flex: 1, textAlign: 'center' }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: COLORS.text }}>{formatNumber(set.num_parts)}</div>
            <div style={{ fontSize: 10, color: COLORS.muted, textTransform: 'uppercase' }}>Pieces</div>
          </div>
          <div style={{ width: 1, background: COLORS.border }} />
          <div style={{ flex: 1, textAlign: 'center' }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: set.retail_price ? COLORS.green : COLORS.muted }}>
              {formatCurrency(set.retail_price)}
            </div>
            <div style={{ fontSize: 10, color: COLORS.muted, textTransform: 'uppercase' }}>Retail</div>
          </div>
        </div>
      </div>
      <div style={{ padding: '0 14px 14px', display: 'flex', gap: 6 }}>
        <button onClick={() => onToggleOwned(set.set_num)} style={{ flex: 1, padding: '7px 0', borderRadius: 8, border: '1px solid ' + (set.owned ? COLORS.green : COLORS.border), background: set.owned ? COLORS.green + '22' : 'transparent', color: set.owned ? COLORS.green : COLORS.muted, fontSize: 12, cursor: 'pointer', fontWeight: 500 }}>
          {set.owned ? 'Owned' : 'Mark Owned'}
        </button>
        <button onClick={() => onToggleWishlist(set.set_num)} style={{ flex: 1, padding: '7px 0', borderRadius: 8, border: '1px solid ' + (set.wishlist ? COLORS.orange : COLORS.border), background: set.wishlist ? COLORS.orange + '22' : 'transparent', color: set.wishlist ? COLORS.orange : COLORS.muted, fontSize: 12, cursor: 'pointer', fontWeight: 500 }}>
          {set.wishlist ? 'Wished' : 'Wishlist'}
        </button>
        <a href={beUrl} target="_blank" rel="noreferrer" style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid ' + COLORS.border, color: COLORS.muted, fontSize: 12, textDecoration: 'none', display: 'flex', alignItems: 'center' }} title="Market price on BrickEconomy">
          💰
        </a>
        <button onClick={() => onRemove(set.set_num)} style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid ' + COLORS.border, background: 'transparent', color: COLORS.muted, fontSize: 12, cursor: 'pointer' }}>
          X
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const stored = JSON.parse(localStorage.getItem('lego-collection') || '[]');
  const [collection, setCollection] = useState(stored);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [sortBy, setSortBy] = useState('added');
  const [tab, setTab] = useState('collection');

  const save = useCallback(function(c) {
    localStorage.setItem('lego-collection', JSON.stringify(c));
  }, []);

  async function addSet() {
    const num = input.trim().replace(/\s/g, '');
    if (!num) return;
    if (collection.find(function(s) { return s.set_num === num || s.set_num === num + '-1'; })) {
      setError('This set is already in your collection.');
      return;
    }
    setLoading(true); setError(''); setSuccess('');
    try {
      const data = await fetchSetData(num);
      const newSet = Object.assign({}, data, { added: Date.now(), owned: true, wishlist: false });
      const updated = [newSet].concat(collection);
      setCollection(updated); save(updated);
      setSuccess('Added "' + data.name + '" to your collection!');
      setInput('');
      setTimeout(function() { setSuccess(''); }, 3000);
    } catch (e) {
      setError('Set not found. Try: 75192, 10281, 42131, 21325');
    }
    setLoading(false);
  }

  function removeSet(setNum) {
    if (!window.confirm('Remove this set?')) return;
    const updated = collection.filter(function(s) { return s.set_num !== setNum; });
    setCollection(updated); save(updated);
  }

  function toggleOwned(setNum) {
    const updated = collection.map(function(s) { return s.set_num === setNum ? Object.assign({}, s, { owned: !s.owned }) : s; });
    setCollection(updated); save(updated);
  }

  function toggleWishlist(setNum) {
    const updated = collection.map(function(s) { return s.set_num === setNum ? Object.assign({}, s, { wishlist: !s.wishlist }) : s; });
    setCollection(updated); save(updated);
  }

  function exportCollection() {
    const blob = new Blob([JSON.stringify(collection, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'lego-collection.json'; a.click();
  }

  function importCollection(e) {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = function(ev) {
      try {
        const data = JSON.parse(ev.target.result);
        setCollection(data); save(data);
        setSuccess('Imported ' + data.length + ' sets!');
        setTimeout(function() { setSuccess(''); }, 3000);
      } catch (err) { setError('Invalid file.'); }
    };
    reader.readAsText(file);
  }

  const visible = collection
    .filter(function(s) {
      if (filter === 'owned') return s.owned;
      if (filter === 'wishlist') return s.wishlist;
      return true;
    })
    .filter(function(s) {
      if (!search) return true;
      const q = search.toLowerCase();
      return s.name.toLowerCase().includes(q) || s.set_num.includes(q) || (s.theme_name || '').toLowerCase().includes(q);
    })
    .sort(function(a, b) {
      if (sortBy === 'year') return (b.year || 0) - (a.year || 0);
      if (sortBy === 'pieces') return (b.num_parts || 0) - (a.num_parts || 0);
      if (sortBy === 'price') return (b.retail_price || 0) - (a.retail_price || 0);
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      return b.added - a.added;
    });

  const owned = collection.filter(function(s) { return s.owned; });
  const totalPieces = owned.reduce(function(sum, s) { return sum + (s.num_parts || 0); }, 0);
  const totalRetail = owned.reduce(function(sum, s) { return sum + (parseFloat(s.retail_price) || 0); }, 0);
  const themes = owned.map(function(s) { return s.theme_name; }).filter(function(t, i, arr) { return t && arr.indexOf(t) === i; });
  const years = owned.map(function(s) { return s.year; }).filter(function(y, i, arr) { return y && arr.indexOf(y) === i; }).sort(function(a, b) { return b - a; });
  const biggestSet = owned.reduce(function(max, s) { return (!max || (s.num_parts || 0) > (max.num_parts || 0)) ? s : max; }, null);
  const mostExpensive = owned.reduce(function(max, s) { return (!max || (parseFloat(s.retail_price) || 0) > (parseFloat(max.retail_price) || 0)) ? s : max; }, null);

  const iStyle = { background: COLORS.surface, border: '1px solid ' + COLORS.border, borderRadius: 10, padding: '12px 16px', fontSize: 15, color: COLORS.text, fontFamily: 'sans-serif', outline: 'none', width: '100%', boxSizing: 'border-box' };
  const tabStyle = function(active) { return { flex: 1, padding: '10px 0', background: active ? COLORS.gold : 'transparent', color: active ? COLORS.black : COLORS.muted, border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: 14, borderRadius: 8, fontFamily: 'sans-serif' }; };

  return (
    <div style={{ minHeight: '100vh', background: COLORS.black, color: COLORS.text, fontFamily: 'Segoe UI, sans-serif' }}>
      <div style={{ background: COLORS.red, padding: '0 20px', display: 'flex', alignItems: 'center', gap: 12, height: 56 }}>
        <div style={{ fontSize: 24 }}>🧱</div>
        <div style={{ fontWeight: 800, fontSize: 20, color: '#fff' }}>BrickVault</div>
        <div style={{ flex: 1 }} />
        <button onClick={exportCollection} style={{ background: 'rgba(255,255,255,0.15)', border: 'none', color: '#fff', padding: '6px 12px', borderRadius: 8, fontSize: 12, cursor: 'pointer' }}>Export</button>
        <label style={{ background: 'rgba(255,255,255,0.15)', border: 'none', color: '#fff', padding: '6px 12px', borderRadius: 8, fontSize: 12, cursor: 'pointer' }}>
          Import<input type="file" accept=".json" onChange={importCollection} style={{ display: 'none' }} />
        </label>
      </div>

      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '24px 16px' }}>
        <div style={{ background: COLORS.surface, border: '1px solid ' + COLORS.border, borderRadius: 14, padding: 20, marginBottom: 24 }}>
          <div style={{ fontSize: 13, color: COLORS.muted, marginBottom: 10, fontWeight: 500 }}>ENTER A LEGO SET NUMBER</div>
          <div style={{ display: 'flex', gap: 10 }}>
            <input value={input} onChange={function(e) { setInput(e.target.value); }} onKeyDown={function(e) { if (e.key === 'Enter') addSet(); }} placeholder="e.g. 75192, 10281, 42131..." style={iStyle} />
            <button onClick={addSet} disabled={loading} style={{ background: COLORS.red, color: '#fff', border: 'none', borderRadius: 10, padding: '12px 20px', fontSize: 14, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }}>
              {loading ? 'Loading...' : '+ Add Set'}
            </button>
          </div>
          {error && <div style={{ marginTop: 10, color: '#FF6B6B', fontSize: 13 }}>{error}</div>}
          {success && <div style={{ marginTop: 10, color: COLORS.green, fontSize: 13 }}>{success}</div>}
          <div style={{ marginTop: 10, fontSize: 12, color: COLORS.muted }}>
            Try: {[['75192','Millennium Falcon'],['10281','Bonsai Tree'],['42131','Caterpillar'],['21325','Medieval Blacksmith']].map(function(pair) {
              return (
                <span key={pair[0]}>
                  <span style={{ color: COLORS.gold, cursor: 'pointer' }} onClick={function() { setInput(pair[0]); }}>{pair[0]}</span>
                  <span style={{ color: COLORS.muted }}> ({pair[1]}) · </span>
                </span>
              );
            })}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 6, background: COLORS.surface, border: '1px solid ' + COLORS.border, borderRadius: 12, padding: 6, marginBottom: 20 }}>
          <button style={tabStyle(tab === 'collection')} onClick={function() { setTab('collection'); }}>Collection ({collection.length})</button>
          <button style={tabStyle(tab === 'stats')} onClick={function() { setTab('stats'); }}>Stats and Value</button>
        </div>

        {tab === 'collection' && (
          <div>
            {collection.length > 0 && (
              <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
                <input value={search} onChange={function(e) { setSearch(e.target.value); }} placeholder="Search sets, themes..." style={{ background: COLORS.surface, border: '1px solid ' + COLORS.border, borderRadius: 10, padding: '9px 14px', fontSize: 13, color: COLORS.text, outline: 'none', maxWidth: 260, boxSizing: 'border-box' }} />
                <div style={{ display: 'flex', gap: 6 }}>
                  {['all','owned','wishlist'].map(function(f) {
                    return <button key={f} onClick={function() { setFilter(f); }} style={{ padding: '9px 14px', borderRadius: 8, border: '1px solid ' + (filter === f ? COLORS.gold : COLORS.border), background: filter === f ? COLORS.gold + '22' : 'transparent', color: filter === f ? COLORS.gold : COLORS.muted, fontSize: 12, cursor: 'pointer', fontWeight: 500, textTransform: 'capitalize' }}>{f}</button>;
                  })}
                </div>
                <select value={sortBy} onChange={function(e) { setSortBy(e.target.value); }} style={{ background: COLORS.surface, border: '1px solid ' + COLORS.border, borderRadius: 10, padding: '9px 14px', fontSize: 13, color: COLORS.text, outline: 'none' }}>
                  <option value="added">Recently Added</option>
                  <option value="year">Year</option>
                  <option value="pieces">Pieces</option>
                  <option value="price">Price</option>
                  <option value="name">Name A-Z</option>
                </select>
              </div>
            )}
            {visible.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '60px 20px', color: COLORS.muted }}>
                <div style={{ fontSize: 56, marginBottom: 16 }}>🧱</div>
                <div style={{ fontSize: 18, fontWeight: 600, color: COLORS.text, marginBottom: 8 }}>Your collection is empty</div>
                <div style={{ fontSize: 14 }}>Enter a LEGO set number above to get started.</div>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
                {visible.map(function(set) {
                  return <SetCard key={set.set_num} set={set} onRemove={removeSet} onToggleOwned={toggleOwned} onToggleWishlist={toggleWishlist} />;
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'stats' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {collection.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 60, color: COLORS.muted }}>Add some sets first to see your stats.</div>
            ) : (
              <div>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
                  <StatBox label="Sets Owned" value={owned.length} color={COLORS.gold} />
                  <StatBox label="Wishlist" value={collection.filter(function(s) { return s.wishlist; }).length} color={COLORS.orange} />
                  <StatBox label="Total Pieces" value={formatNumber(totalPieces)} color={COLORS.blue} />
                  <StatBox label="Retail Value" value={formatCurrency(totalRetail)} color={COLORS.green} />
                  <StatBox label="Themes" value={themes.length} color={COLORS.red} />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
                  {biggestSet && (
                    <div style={{ background: COLORS.surface, border: '1px solid ' + COLORS.border, borderRadius: 12, padding: 16 }}>
                      <div style={{ fontSize: 11, color: COLORS.muted, textTransform: 'uppercase', marginBottom: 8 }}>Biggest Set</div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{biggestSet.name}</div>
                      <div style={{ color: COLORS.blue, fontSize: 20, fontWeight: 700, marginTop: 4 }}>{formatNumber(biggestSet.num_parts)} pieces</div>
                    </div>
                  )}
                  {mostExpensive && mostExpensive.retail_price && (
                    <div style={{ background: COLORS.surface, border: '1px solid ' + COLORS.border, borderRadius: 12, padding: 16 }}>
                      <div style={{ fontSize: 11, color: COLORS.muted, textTransform: 'uppercase', marginBottom: 8 }}>Most Expensive</div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{mostExpensive.name}</div>
                      <div style={{ color: COLORS.green, fontSize: 20, fontWeight: 700, marginTop: 4 }}>{formatCurrency(mostExpensive.retail_price)}</div>
                    </div>
                  )}
                </div>

                <div style={{ background: COLORS.surface, border: '1px solid ' + COLORS.border, borderRadius: 12, padding: 16, marginBottom: 16 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 12 }}>Themes in Your Collection</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {themes.map(function(theme) {
                      const count = owned.filter(function(s) { return s.theme_name === theme; }).length;
                      const tc = themeColor(theme);
                      return (
                        <span key={theme} style={{ background: tc + '22', color: tc, border: '1px solid ' + tc + '44', borderRadius: 20, padding: '4px 12px', fontSize: 13, fontWeight: 500 }}>
                          {theme} ({count})
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div style={{ background: COLORS.surface, border: '1px solid ' + COLORS.border, borderRadius: 12, padding: 16, marginBottom: 16 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 12 }}>Sets by Year</div>
                  {years.map(function(year) {
                    const count = owned.filter(function(s) { return s.year === year; }).length;
                    const pct = (count / owned.length) * 100;
                    return (
                      <div key={year} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                        <div style={{ width: 40, fontSize: 12, color: COLORS.muted, textAlign: 'right' }}>{year}</div>
                        <div style={{ flex: 1, background: COLORS.darkgray, borderRadius: 4, height: 8, overflow: 'hidden' }}>
                          <div style={{ width: pct + '%', height: '100%', background: COLORS.gold, borderRadius: 4 }} />
                        </div>
                        <div style={{ width: 20, fontSize: 12, color: COLORS.text }}>{count}</div>
                      </div>
                    );
                  })}
                </div>

                <div style={{ background: '#1A2A1A', border: '1px solid ' + COLORS.green + '44', borderRadius: 12, padding: 16 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: COLORS.green, marginBottom: 6 }}>Live Market Pricing</div>
                  <div style={{ fontSize: 13, color: COLORS.muted, lineHeight: 1.6 }}>
                    Retail prices are original MSRP from Brickset. For current resale values click the money bag button on any card — it opens BrickEconomy which tracks live eBay, BrickLink and StockX prices updated hourly.
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}