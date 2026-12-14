import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowUpRight, BadgeCheck, BarChart3, Download, ExternalLink, Eye, FilePlus2, Globe2, LayoutDashboard, Link2, Loader2, Palette, Plus, Save, Sparkles, Trash2, UserRound, WandSparkles } from 'lucide-react'
import { toPng } from 'html-to-image'
import { api } from './api'
import type { Profile, ProfilePayload, LinkItem } from './types'

const blank: ProfilePayload = { name: 'Alex Morgan', headline: 'Product Designer & Creative Thinker', bio: 'I turn complex problems into simple, thoughtful digital experiences. Passionate about design systems, accessibility, and building products people love.', email: 'alex@example.com', location: 'Hyderabad, India', image_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500', skills: ['Product Design','Figma','Design Systems','Prototyping'], links: [{label:'Portfolio',url:'https://example.com'},{label:'LinkedIn',url:'https://linkedin.com'}], theme: 'midnight', accent: '#9b8cff' }
const themes = ['midnight','paper','ocean','sunset']
const initials = (name: string) => name.split(' ').map(x=>x[0]).slice(0,2).join('').toUpperCase() || 'PF'

export default function App() {
  const [profiles,setProfiles] = useState<Profile[]>([])
  const [form,setForm] = useState<ProfilePayload>(blank)
  const [active,setActive] = useState<Profile|null>(null)
  const [tab,setTab] = useState<'editor'|'analytics'>('editor')
  const [busy,setBusy] = useState(false)
  const [message,setMessage] = useState('')
  const [error,setError] = useState('')
  const [enhanceStyle,setEnhanceStyle] = useState('professional')
  const [analytics,setAnalytics] = useState<{views:number;link_clicks:number;top_links:[string,number][];views_last_7_days:number[]}|null>(null)
  const cardRef = useRef<HTMLDivElement>(null)

  const load = async () => { try { setProfiles(await api.list()) } catch(e) { setError((e as Error).message) } }
  useEffect(()=>{ void load() },[])
  const update = (key: keyof ProfilePayload, value: unknown) => setForm(prev=>({...prev,[key]:value}))
  const skillText = useMemo(()=>form.skills.join(', '),[form.skills])
  const linkText = useMemo(()=>form.links.map(l=>`${l.label}|${l.url}`).join('\n'),[form.links])

  const startNew = () => { setActive(null); setForm({...blank,skills:[...blank.skills],links:[...blank.links]}); setTab('editor'); setMessage('New profile ready') }
  const edit = (p: Profile) => {
    setActive(p); setForm({name:p.name,headline:p.headline,bio:p.bio,email:p.email,location:p.location,image_url:p.image_url,skills:p.skills||[],links:p.links||[],theme:p.theme,accent:p.accent}); setTab('editor'); setMessage(`Editing ${p.name}`)
  }
  const save = async () => {
    setBusy(true); setError(''); setMessage('')
    try {
      const result = active ? await api.update(active.id,form) : await api.create(form)
      setActive(result); setMessage(active ? 'Changes saved successfully' : 'Profile created successfully'); await load()
    } catch(e) { setError((e as Error).message) } finally { setBusy(false) }
  }
  const publish = async () => {
    if(!active) { setError('Save this profile before publishing.'); return }
    try { const p= active.is_published ? await api.unpublish(active.id) : await api.publish(active.id); setActive(p); await load(); setMessage(p.is_published?'Profile is now public':'Profile unpublished') } catch(e) { setError((e as Error).message) }
  }
  const enhance = async () => {
    if(form.bio.trim().length<5) { setError('Add a little more bio text first.'); return }
    setBusy(true); setError('')
    try { const result=await api.enhance(form.bio,enhanceStyle); update('bio',result.enhanced_bio); setMessage(result.note) } catch(e) { setError((e as Error).message) } finally { setBusy(false) }
  }
  const exportCard = async () => {
    if(!cardRef.current) return
    try { const data=await toPng(cardRef.current,{pixelRatio:2,cacheBust:true}); const a=document.createElement('a'); a.download=`${form.name.toLowerCase().replace(/\s+/g,'-')}-profile.png`; a.href=data; a.click(); setMessage('PNG exported') } catch { setError('Could not export card. Check that the profile image is accessible.') }
  }
  const remove = async (p:Profile) => {
    if(!confirm(`Delete ${p.name}'s profile? This cannot be undone.`)) return
    try { await api.remove(p.id); if(active?.id===p.id) startNew(); await load(); setMessage('Profile deleted') } catch(e) { setError((e as Error).message) }
  }
  const openAnalytics = async () => {
    if(!active) { setError('Save a profile to view analytics.'); return }
    try { setAnalytics(await api.analytics(active.id)); setTab('analytics') } catch(e) { setError((e as Error).message) }
  }
  const trackLink = async (label:string) => { if(active) { try { await fetch(`/api/profiles/${active.id}/events`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({event_type:'link_click',target:label})}) } catch {} } }

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Sparkles size={19}/></div><span>profile<span className="brand-light">forge</span></span><span className="beta">STUDIO</span></div>
      <div className="workspace-label">WORKSPACE</div>
      <button className={`nav-item ${tab==='editor'?'selected':''}`} onClick={()=>setTab('editor')}><LayoutDashboard size={17}/> Profile studio</button>
      <button className={`nav-item ${tab==='analytics'?'selected':''}`} onClick={openAnalytics}><BarChart3 size={17}/> Analytics</button>
      <div className="side-divider"/>
      <div className="side-heading"><span>YOUR PROFILES</span><button onClick={startNew} title="Create profile"><Plus size={16}/></button></div>
      <div className="profile-list">
        {profiles.map(p=><button key={p.id} className={`profile-row ${active?.id===p.id?'active':''}`} onClick={()=>edit(p)}><span className="mini-avatar">{initials(p.name)}</span><span className="profile-row-text"><b>{p.name}</b><small>{p.is_published?'Published':'Draft'}</small></span><span className={`status-dot ${p.is_published?'live':''}`}/></button>)}
        {!profiles.length && <p className="empty-small">Your saved profiles will appear here.</p>}
      </div>
      <div className="sidebar-bottom"><div className="avatar-small">PF</div><div><b>Creator workspace</b><small>Personal plan · Local demo</small></div></div>
    </aside>

    <main className="main">
      <header className="topbar"><div><div className="breadcrumb">WORKSPACE <span>/</span> {tab==='editor'?'PROFILE STUDIO':'ANALYTICS'}</div><h1>{tab==='editor'?'Create your digital identity':'Profile performance'}</h1></div><div className="top-actions"><span className="secure-label"><span/> Autosave-ready workspace</span><button className="button primary" onClick={startNew}><FilePlus2 size={16}/> New profile</button></div></header>
      {(message||error)&&<div className={`notice ${error?'error':''}`}>{error||message}<button onClick={()=>{setError('');setMessage('')}}>×</button></div>}
      {tab==='analytics' ? <section className="analytics-view">
        <div className="section-intro"><div><span className="eyebrow">INSIGHTS</span><h2>{active?.name || 'Select a profile'}</h2><p>Understand how people interact with your published identity.</p></div></div>
        {analytics ? <><div className="stat-grid"><div className="stat-card"><Eye/><span>Total profile views</span><strong>{analytics.views}</strong><small>All-time public visits</small></div><div className="stat-card"><Link2/><span>Link interactions</span><strong>{analytics.link_clicks}</strong><small>Tracked link clicks</small></div><div className="stat-card"><Globe2/><span>Publishing status</span><strong>{active?.is_published?'Live':'Draft'}</strong><small>{active?.is_published?'Visible to anyone with the link':'Not publicly accessible'}</small></div></div><div className="panel chart-panel"><div className="panel-head"><div><h3>Views over the last 7 days</h3><p>Daily public profile visits</p></div><span className="chart-tag">LAST 7 DAYS</span></div><div className="bar-chart">{analytics.views_last_7_days.map((v,i)=><div className="bar-wrap" key={i}><div className="bar-value">{v}</div><div className="bar" style={{height:`${Math.max(5,v*18)}px`}}/><small>{['M','T','W','T','F','S','S'][i]}</small></div>)}</div></div></> : <div className="empty-state"><BarChart3 size={30}/><h3>No analytics selected</h3><p>Choose a saved profile and open Analytics to inspect its performance.</p></div>}
      </section> : <div className="studio-grid">
        <section className="editor-column">
          <div className="section-intro"><div><span className="eyebrow">PROFILE CONFIGURATION</span><h2>Build your profile</h2><p>Shape the details people see when they discover you.</p></div><span className="step-pill"><span/> EDITOR</span></div>
          <div className="panel form-panel">
            <div className="panel-title"><div className="icon-tile"><UserRound size={17}/></div><div><h3>Personal information</h3><p>Your identity starts here.</p></div></div>
            <div className="form-grid">
              <label className="field"><span>Full name <i>*</i></span><input value={form.name} onChange={e=>update('name',e.target.value)} placeholder="e.g. Alex Morgan"/></label>
              <label className="field"><span>Professional headline</span><input value={form.headline} onChange={e=>update('headline',e.target.value)} placeholder="e.g. Product Designer"/></label>
              <label className="field"><span>Email address</span><input type="email" value={form.email} onChange={e=>update('email',e.target.value)} placeholder="you@example.com"/></label>
              <label className="field"><span>Location</span><input value={form.location} onChange={e=>update('location',e.target.value)} placeholder="City, Country"/></label>
              <label className="field full"><span>Profile image URL</span><input value={form.image_url} onChange={e=>update('image_url',e.target.value)} placeholder="https://..."/><small>Use a publicly accessible image URL in this starter.</small></label>
              <label className="field full"><span>About you</span><textarea rows={4} value={form.bio} onChange={e=>update('bio',e.target.value)} maxLength={1200} placeholder="Tell people what you do and what you care about..."/><div className="field-footer"><small>{form.bio.length}/1200 characters</small><div className="ai-controls"><select value={enhanceStyle} onChange={e=>setEnhanceStyle(e.target.value)}><option value="professional">Professional</option><option value="friendly">Friendly</option><option value="concise">Concise</option></select><button className="text-button" onClick={enhance} disabled={busy}><WandSparkles size={14}/> Enhance bio</button></div></div></label>
              <label className="field full"><span>Skills <small>Separate with commas</small></span><input value={skillText} onChange={e=>update('skills',e.target.value.split(',').map(s=>s.trim()).filter(Boolean).slice(0,20))} placeholder="Design, Strategy, Figma..."/></label>
              <label className="field full"><span>Social & portfolio links <small>One per line: label|URL</small></span><textarea rows={3} value={linkText} onChange={e=>update('links',e.target.value.split('\n').filter(Boolean).map(line=>{const [label,...rest]=line.split('|');return {label:(label||'Link').trim(),url:rest.join('|').trim()}}).filter(x=>x.url).slice(0,8) as LinkItem[]) } placeholder={'Portfolio|https://example.com\\nLinkedIn|https://linkedin.com'}/></label>
            </div>
          </div>
          <div className="panel theme-panel"><div className="panel-title"><div className="icon-tile"><Palette size={17}/></div><div><h3>Visual direction</h3><p>Choose the atmosphere for your card.</p></div></div><div className="theme-options">{themes.map(t=><button key={t} className={`theme-choice ${form.theme===t?'chosen':''}`} onClick={()=>update('theme',t)}><span className={`theme-swatch ${t}`}/><b>{t[0].toUpperCase()+t.slice(1)}</b>{form.theme===t&&<BadgeCheck size={15}/>}</button>)}</div><label className="accent-field"><span>Accent color</span><input type="color" value={form.accent} onChange={e=>update('accent',e.target.value)}/><code>{form.accent}</code></label></div>
          <div className="form-actions"><button className="button secondary" onClick={startNew}>Reset</button><button className="button primary" onClick={save} disabled={busy||form.name.trim().length<2}>{busy?<Loader2 className="spin" size={16}/>:<Save size={16}/>} {active?'Save changes':'Create profile'}</button></div>
        </section>

        <aside className="preview-column">
          <div className="preview-sticky"><div className="preview-heading"><div><span className="eyebrow">LIVE CANVAS</span><h2>Card preview</h2></div><span className="live-indicator"><span/> LIVE</span></div>
            <div className="card-stage"><div className={`profile-card ${form.theme}`} ref={cardRef} style={{'--accent':form.accent} as React.CSSProperties}>
              <div className="card-topline"><span className="card-brand"><span className="brand-dot"/> PROFILE / ID</span><span className="card-index">DIGITAL CARD</span></div>
              <div className="card-person"><div className="portrait">{form.image_url?<img src={form.image_url} alt="Profile" onError={e=>{(e.currentTarget as HTMLImageElement).style.display='none'}}/>:<span>{initials(form.name)}</span>}</div><div className="verified"><BadgeCheck size={13}/> PERSONAL PROFILE</div></div>
              <h2>{form.name||'Your name'}</h2><h4>{form.headline||'Your professional headline'}</h4>
              <p className="card-bio">{form.bio||'Your introduction will appear here. Add a few sentences about your work and interests.'}</p>
              {form.location&&<div className="card-location"><Globe2 size={13}/>{form.location}</div>}
              <div className="card-skills">{form.skills.slice(0,5).map(s=><span key={s}>{s}</span>)}</div>
              <div className="card-bottom"><span>{form.email||'your@email.com'}</span><span className="card-arrow"><ArrowUpRight size={16}/></span></div>
            </div><div className="preview-caption"><span><span className="green-dot"/> Changes reflected instantly</span><span>PREVIEW · 01</span></div></div>
            <div className="preview-tools"><button className="button secondary" onClick={exportCard}><Download size={15}/> Export PNG</button><button className="button secondary" onClick={publish} disabled={!active}><Globe2 size={15}/>{active?.is_published?'Unpublish':'Publish'}</button></div>
            {active?.is_published&&<div className="published-box"><div><BadgeCheck size={16}/><span><b>Profile is live</b><small>/p/{active.slug}</small></span></div><button onClick={()=>navigator.clipboard.writeText(`${location.origin}/p/${active.slug}`)}>Copy link</button></div>}
            {active&&<div className="management-row"><button onClick={openAnalytics}><BarChart3 size={14}/> View analytics</button><button onClick={()=>remove(active)}><Trash2 size={14}/> Delete profile</button></div>}
            <div className="preview-note"><Sparkles size={15}/><p><b>Design tip</b> Keep your headline specific and your bio focused. A clear profile makes a stronger first impression.</p></div>
          </div>
        </aside>
      </div>}
      <footer className="footer"><span>PROFILEFORGE <i>·</i> DIGITAL IDENTITY STUDIO</span><span>BUILT FOR YOUR NEXT INTRODUCTION</span></footer>
    </main>
  </div>
}
