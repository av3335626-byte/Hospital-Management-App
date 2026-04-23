import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import API from "./api";

/* ═══════════════════════════════════════════════════════════════════════════
   PALETTE & DESIGN TOKENS
   ═══════════════════════════════════════════════════════════════════════════ */
const P = {
  bg:"#050d1a",surface:"rgba(12,28,54,0.85)",surfaceLight:"rgba(16,38,72,0.7)",
  border:"rgba(56,130,246,0.2)",borderGlow:"rgba(56,130,246,0.5)",
  accent:"#3882f6",accentGlow:"rgba(56,130,246,0.35)",
  emerald:"#10b981",amber:"#f59e0b",rose:"#f43f5e",violet:"#8b5cf6",cyan:"#06b6d4",
  text:"#e2eaf6",textMuted:"#7a94b8",
};
const toneMap={accent:P.accent,amber:P.amber,cyan:P.cyan,emerald:P.emerald,rose:P.rose,violet:P.violet};
const sevBadge={critical:"badge-rose",warning:"badge-amber",success:"badge-green",info:"badge-blue"};

/* ═══════════════════════════════════════════════════════════════════════════
   GLOBAL CSS — with 3D animations, glassmorphism, holographic effects
   ═══════════════════════════════════════════════════════════════════════════ */
const css=`
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
body{background:${P.bg};color:${P.text};font-family:'Space Grotesk',sans-serif;overflow-x:hidden}

/* ── Animated Grid + Particles ─────────────────────────────── */
.grid-bg{position:fixed;inset:0;z-index:0;
  background-image:linear-gradient(rgba(56,130,246,0.03) 1px,transparent 1px),linear-gradient(90deg,rgba(56,130,246,0.03) 1px,transparent 1px);
  background-size:40px 40px;animation:gridPulse 8s ease-in-out infinite}
@keyframes gridPulse{0%,100%{opacity:.5}50%{opacity:1}}

.particle{position:fixed;border-radius:50%;pointer-events:none;z-index:0;opacity:0;animation:particleFloat 12s ease-in-out infinite}
@keyframes particleFloat{
  0%{opacity:0;transform:translateY(100vh) scale(0)}
  10%{opacity:.6}50%{opacity:.3}
  90%{opacity:0}100%{opacity:0;transform:translateY(-20vh) scale(1.2)}
}

/* ── Floating Orbs ─────────────────────────────────────────── */
.orb{position:fixed;border-radius:50%;filter:blur(80px);pointer-events:none;z-index:0;animation:float 10s ease-in-out infinite}
@keyframes float{0%,100%{transform:translateY(0)scale(1)}50%{transform:translateY(-20px)scale(1.05)}}

/* ── 3D Card Tilt ──────────────────────────────────────────── */
.tilt-card{transition:transform .3s ease,box-shadow .3s ease;transform-style:preserve-3d;perspective:1000px}
.tilt-card:hover{transform:perspective(1000px) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg)) translateZ(10px);
  box-shadow:0 20px 60px rgba(56,130,246,0.2),0 0 40px rgba(56,130,246,0.1)}

/* ── Sidebar ───────────────────────────────────────────────── */
.sidebar{position:fixed;left:0;top:0;height:100vh;width:260px;background:rgba(5,13,26,0.95);
  border-right:1px solid ${P.border};backdrop-filter:blur(20px) saturate(180%);z-index:100;
  display:flex;flex-direction:column;padding:0 0 20px;box-shadow:4px 0 30px rgba(0,0,0,0.4);transition:transform .3s ease}
.logo-area{padding:24px 20px;border-bottom:1px solid ${P.border};display:flex;align-items:center;gap:12px}
.logo-icon{width:40px;height:40px;border-radius:12px;
  background:linear-gradient(135deg,${P.accent},${P.violet});display:flex;align-items:center;justify-content:center;
  font-size:20px;box-shadow:0 0 20px ${P.accentGlow};animation:logoGlow 3s ease-in-out infinite}
@keyframes logoGlow{0%,100%{box-shadow:0 0 20px ${P.accentGlow}}50%{box-shadow:0 0 40px ${P.accent},0 0 80px ${P.accentGlow}}}
.logo-text{font-weight:700;font-size:18px;letter-spacing:-.3px}
.logo-sub{font-size:10px;color:${P.textMuted};letter-spacing:2px;text-transform:uppercase}
.nav-section{padding:16px 12px 0;flex:1;overflow-y:auto}
.nav-label{font-size:10px;font-weight:600;letter-spacing:2px;text-transform:uppercase;color:${P.textMuted};padding:0 8px 8px}
.nav-item{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;margin-bottom:2px;cursor:pointer;
  color:${P.textMuted};font-size:14px;font-weight:500;transition:all .2s;position:relative;overflow:hidden}
.nav-item:hover{color:${P.text};background:rgba(56,130,246,0.08)}
.nav-item.active{color:#fff;background:linear-gradient(135deg,rgba(56,130,246,0.25),rgba(139,92,246,0.15));
  border:1px solid ${P.border};box-shadow:inset 0 0 20px rgba(56,130,246,0.1)}
.nav-item.active::before{content:'';position:absolute;left:0;top:0;bottom:0;width:3px;
  background:linear-gradient(${P.accent},${P.violet});border-radius:0 2px 2px 0;
  box-shadow:0 0 12px ${P.accent},0 0 24px ${P.accentGlow};animation:sideGlow 2s ease-in-out infinite}
@keyframes sideGlow{0%,100%{box-shadow:0 0 8px ${P.accent}}50%{box-shadow:0 0 20px ${P.accent},0 0 40px ${P.accentGlow}}}
.nav-badge{margin-left:auto;background:${P.rose};color:#fff;font-size:10px;font-weight:700;
  padding:1px 6px;border-radius:10px;min-width:18px;text-align:center}

/* ── Main & Topbar ─────────────────────────────────────────── */
.main{margin-left:260px;min-height:100vh;position:relative;z-index:1}
.topbar{position:sticky;top:0;z-index:50;background:rgba(5,13,26,0.8);backdrop-filter:blur(20px);
  border-bottom:1px solid ${P.border};padding:0 28px;height:64px;display:flex;align-items:center;gap:16px}
.topbar-title{font-size:18px;font-weight:600;flex:1}
.topbar-sub{font-size:12px;color:${P.textMuted}}
.search-bar{background:rgba(16,38,72,0.6);border:1px solid ${P.border};border-radius:10px;padding:8px 14px;
  display:flex;align-items:center;gap:8px;width:240px;transition:border-color .2s}
.search-bar:focus-within{border-color:${P.borderGlow}}
.search-bar input{background:none;border:none;outline:none;color:${P.text};font-size:13px;font-family:inherit;width:100%}
.search-bar input::placeholder{color:${P.textMuted}}
.avatar{width:36px;height:36px;border-radius:50%;background:linear-gradient(135deg,${P.accent},${P.violet});
  display:flex;align-items:center;justify-content:center;font-weight:700;font-size:14px;cursor:pointer;border:2px solid ${P.border}}
.content{padding:24px 28px}

/* ── Stat Cards ────────────────────────────────────────────── */
.stats-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:24px}
.stat-card{background:${P.surface};border:1px solid ${P.border};border-radius:16px;padding:20px;
  backdrop-filter:blur(20px) saturate(180%);position:relative;overflow:hidden;
  transition:transform .3s,border-color .3s,box-shadow .3s;cursor:default}
.stat-card:hover{transform:perspective(800px) rotateY(2deg) translateY(-4px) translateZ(8px);
  border-color:${P.borderGlow};box-shadow:0 12px 40px rgba(56,130,246,0.18)}
.stat-card::before{content:'';position:absolute;top:0;right:0;width:100px;height:100px;border-radius:50%;opacity:.06;filter:blur(30px)}
.stat-card.blue::before{background:${P.accent};top:-20px;right:-20px}
.stat-card.emerald::before{background:${P.emerald};top:-20px;right:-20px}
.stat-card.amber::before{background:${P.amber};top:-20px;right:-20px}
.stat-card.rose::before{background:${P.rose};top:-20px;right:-20px}
.stat-icon{width:44px;height:44px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:20px;margin-bottom:14px}
.stat-icon.blue{background:rgba(56,130,246,0.15);box-shadow:0 0 12px rgba(56,130,246,0.2)}
.stat-icon.emerald{background:rgba(16,185,129,0.15);box-shadow:0 0 12px rgba(16,185,129,0.2)}
.stat-icon.amber{background:rgba(245,158,11,0.15);box-shadow:0 0 12px rgba(245,158,11,0.2)}
.stat-icon.rose{background:rgba(244,63,94,0.15);box-shadow:0 0 12px rgba(244,63,94,0.2)}
.stat-value{font-size:28px;font-weight:700;line-height:1;margin-bottom:4px}
.stat-label{font-size:12px;color:${P.textMuted};font-weight:500}
.stat-change{font-size:11px;font-weight:600;display:flex;align-items:center;gap:3px;margin-top:8px}
.stat-change.up{color:${P.emerald}}.stat-change.down{color:${P.rose}}

/* ── Panels ────────────────────────────────────────────────── */
.panel{background:${P.surface};border:1px solid ${P.border};border-radius:16px;backdrop-filter:blur(20px) saturate(180%);overflow:hidden;
  transition:border-color .3s,box-shadow .3s}
.panel:hover{border-color:rgba(56,130,246,0.3)}
.panel-header{padding:16px 20px;border-bottom:1px solid ${P.border};display:flex;align-items:center;justify-content:space-between}
.panel-title{font-size:14px;font-weight:600}
.panel-body{padding:16px 20px}

/* ── Grid Layouts ──────────────────────────────────────────── */
.grid-2{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:24px}
.grid-3{display:grid;grid-template-columns:2fr 1fr;gap:16px;margin-bottom:24px}
.command-shell{display:grid;grid-template-columns:1.4fr .9fr;gap:16px;margin-bottom:24px}
.command-stack{display:grid;gap:16px}

/* ── Spotlight ─────────────────────────────────────────────── */
.spotlight-card{position:relative;overflow:hidden;border-radius:18px;padding:20px;
  background:radial-gradient(circle at top right,rgba(139,92,246,0.22),transparent 34%),
  linear-gradient(135deg,rgba(56,130,246,0.18),rgba(6,182,212,0.08));border:1px solid rgba(56,130,246,0.24);margin-bottom:16px}
.spotlight-kicker{font-size:10px;letter-spacing:2px;text-transform:uppercase;color:${P.textMuted};margin-bottom:10px}
.spotlight-title{font-size:22px;font-weight:700;max-width:420px;line-height:1.1}
.spotlight-message{font-size:13px;color:${P.textMuted};margin-top:10px;max-width:520px}
.spotlight-meta{display:flex;align-items:center;gap:12px;margin-top:16px;flex-wrap:wrap}

.pulse-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin-bottom:16px}
.pulse-card{background:rgba(10,22,44,0.72);border:1px solid ${P.border};border-radius:14px;padding:14px;min-height:110px;
  transition:transform .2s,box-shadow .2s}
.pulse-card:hover{transform:translateY(-2px);box-shadow:0 8px 24px rgba(0,0,0,0.3)}
.pulse-label{font-size:11px;color:${P.textMuted};letter-spacing:1px;text-transform:uppercase}
.pulse-value{font-size:24px;font-weight:700;margin-top:10px}
.pulse-detail{font-size:12px;color:${P.textMuted};margin-top:8px;line-height:1.5}

.insight-list{display:grid;gap:10px}
.insight-card{display:grid;grid-template-columns:auto 1fr auto;gap:12px;align-items:center;
  background:rgba(8,18,36,0.75);border:1px solid ${P.border};border-radius:14px;padding:12px 14px;
  transition:transform .2s}.insight-card:hover{transform:translateX(4px)}
.insight-dot{width:12px;height:12px;border-radius:50%;box-shadow:0 0 14px currentColor}
.insight-title{font-size:13px;font-weight:700}
.insight-desc{font-size:12px;color:${P.textMuted};margin-top:4px;line-height:1.45}

.forecast-track{display:grid;grid-template-columns:repeat(6,1fr);gap:10px;align-items:end;height:180px}
.forecast-col{display:flex;flex-direction:column;align-items:center;gap:8px}
.forecast-meter{width:100%;height:120px;border-radius:14px;padding:8px;background:rgba(9,19,38,0.85);
  border:1px solid ${P.border};display:flex;align-items:end}
.forecast-fill{width:100%;border-radius:10px;min-height:14px;transition:height .7s ease;box-shadow:0 0 20px rgba(56,130,246,0.18)}
.forecast-load{font-size:11px;font-family:'JetBrains Mono',monospace}
.forecast-label{font-size:11px;color:${P.textMuted}}
.forecast-detail{font-size:10px;color:${P.textMuted};text-align:center}

.action-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin-top:16px}
.action-card{border-radius:14px;padding:14px;border:1px solid ${P.border};background:rgba(8,18,36,0.75);
  min-height:132px;display:flex;flex-direction:column;justify-content:space-between;
  transition:transform .2s,border-color .2s}
.action-card:hover{transform:translateY(-3px);border-color:${P.borderGlow}}
.action-title{font-size:13px;font-weight:700}
.action-desc{font-size:12px;color:${P.textMuted};line-height:1.5;margin-top:8px}

/* ── Table ─────────────────────────────────────────────────── */
.data-table{width:100%;border-collapse:collapse}
.data-table th{padding:10px 12px;text-align:left;font-size:11px;font-weight:600;
  color:${P.textMuted};text-transform:uppercase;letter-spacing:1px;border-bottom:1px solid ${P.border}}
.data-table td{padding:12px;font-size:13px;border-bottom:1px solid rgba(56,130,246,0.07);vertical-align:middle}
.data-table tr:last-child td{border-bottom:none}
.data-table tr{transition:background .15s}
.data-table tr:hover td{background:rgba(56,130,246,0.04)}

/* ── Badges ────────────────────────────────────────────────── */
.badge{font-size:10px;font-weight:700;padding:3px 8px;border-radius:6px;text-transform:uppercase;letter-spacing:.5px;
  position:relative;overflow:hidden}
.badge-blue{background:rgba(56,130,246,0.15);color:${P.accent}}
.badge-green{background:rgba(16,185,129,0.15);color:${P.emerald}}
.badge-amber{background:rgba(245,158,11,0.15);color:${P.amber}}
.badge-rose{background:rgba(244,63,94,0.15);color:${P.rose}}
.badge-violet{background:rgba(139,92,246,0.15);color:${P.violet}}
.badge-gray{background:rgba(255,255,255,0.06);color:${P.textMuted}}
.badge-cyan{background:rgba(6,182,212,0.15);color:${P.cyan}}

/* ── Holographic shimmer on hover ──────────────────────────── */
.badge::after{content:'';position:absolute;top:0;left:-100%;width:100%;height:100%;
  background:linear-gradient(90deg,transparent,rgba(255,255,255,0.15),transparent);
  transition:left .6s ease}
.badge:hover::after{left:100%}

/* ── Buttons ───────────────────────────────────────────────── */
.btn{padding:8px 16px;border-radius:8px;border:none;cursor:pointer;font-size:13px;font-weight:600;
  font-family:inherit;transition:all .2s;display:inline-flex;align-items:center;gap:6px}
.btn-primary{background:linear-gradient(135deg,${P.accent},#2563eb);color:#fff;box-shadow:0 0 20px ${P.accentGlow}}
.btn-primary:hover{transform:translateY(-2px);box-shadow:0 8px 32px ${P.accentGlow}}
.btn-ghost{background:rgba(56,130,246,0.1);color:${P.accent};border:1px solid ${P.border}}
.btn-ghost:hover{background:rgba(56,130,246,0.2);border-color:${P.borderGlow}}
.btn-danger{background:rgba(244,63,94,0.15);color:${P.rose};border:1px solid rgba(244,63,94,0.3)}
.btn-danger:hover{background:rgba(244,63,94,0.25)}
.btn-success{background:rgba(16,185,129,0.15);color:${P.emerald};border:1px solid rgba(16,185,129,0.3)}
.btn-success:hover{background:rgba(16,185,129,0.25)}

/* ── 3D Modal ──────────────────────────────────────────────── */
.modal-overlay{position:fixed;inset:0;z-index:200;background:rgba(2,8,20,0.75);backdrop-filter:blur(12px);
  display:flex;justify-content:center;align-items:flex-start;padding:60px 16px 24px;overflow-y:auto}
.modal-box{width:min(640px,100%);background:rgba(5,13,26,0.97);border:1px solid rgba(56,130,246,0.28);
  border-radius:20px;overflow:hidden;box-shadow:0 24px 80px rgba(2,8,20,0.55);
  animation:modalIn .4s cubic-bezier(.2,.9,.3,1) forwards}
@keyframes modalIn{
  from{opacity:0;transform:perspective(800px) rotateX(-8deg) translateY(60px) scale(.95)}
  to{opacity:1;transform:perspective(800px) rotateX(0) translateY(0) scale(1)}}
.modal-header{padding:18px 24px;border-bottom:1px solid ${P.border};display:flex;align-items:center;justify-content:space-between}
.modal-body{padding:20px 24px;max-height:60vh;overflow-y:auto}
.modal-footer{padding:16px 24px;border-top:1px solid ${P.border};display:flex;justify-content:flex-end;gap:10px}

/* ── Form Elements ─────────────────────────────────────────── */
.form-group{margin-bottom:16px}
.form-label{display:block;font-size:12px;font-weight:600;color:${P.textMuted};margin-bottom:6px;letter-spacing:.5px;text-transform:uppercase}
.form-input,.form-select,.form-textarea{width:100%;background:rgba(16,38,72,0.4);border:1px solid ${P.border};
  border-radius:10px;padding:10px 14px;color:${P.text};font-size:14px;font-family:inherit;outline:none;
  transition:border-color .2s,box-shadow .2s}
.form-input:focus,.form-select:focus,.form-textarea:focus{border-color:${P.accent};
  box-shadow:0 0 0 3px ${P.accentGlow},0 0 20px rgba(56,130,246,0.1)}
.form-select{appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%237a94b8' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");
  background-repeat:no-repeat;background-position:right 12px center;padding-right:36px}
.form-select option{background:${P.bg};color:${P.text}}
.form-textarea{min-height:80px;resize:vertical}
.form-row{display:grid;grid-template-columns:1fr 1fr;gap:14px}

/* ── Bar chart ─────────────────────────────────────────────── */
.bar-chart{display:flex;align-items:flex-end;gap:8px;height:120px}
.bar-col{flex:1;display:flex;flex-direction:column;align-items:center;gap:6px}
.bar-fill{width:100%;border-radius:6px 6px 0 0;background:linear-gradient(to top,${P.accent},${P.violet});
  min-height:4px;transition:height .8s cubic-bezier(.34,1.56,.64,1);box-shadow:0 0 12px ${P.accentGlow}}
.bar-label{font-size:10px;color:${P.textMuted}}

/* ── Donut ──────────────────────────────────────────────────── */
.donut-container{position:relative;width:140px;height:140px;margin:0 auto}
.donut-svg{transform:rotate(-90deg)}
.donut-center{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center}

/* ── Bed Map ───────────────────────────────────────────────── */
.bed-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}
.bed-cell{aspect-ratio:1;border-radius:10px;border:1px solid;display:flex;flex-direction:column;
  align-items:center;justify-content:center;font-size:9px;font-weight:600;cursor:pointer;
  transition:transform .2s,box-shadow .2s}
.bed-cell:hover{transform:scale(1.12) translateZ(10px)}
.bed-available{border-color:rgba(16,185,129,0.4);background:rgba(16,185,129,0.1);color:${P.emerald};box-shadow:0 0 8px rgba(16,185,129,0.15)}
.bed-occupied{border-color:rgba(244,63,94,0.4);background:rgba(244,63,94,0.1);color:${P.rose};box-shadow:0 0 8px rgba(244,63,94,0.1)}
.bed-reserved{border-color:rgba(245,158,11,0.4);background:rgba(245,158,11,0.1);color:${P.amber}}
.bed-maintenance{border-color:rgba(245,158,11,0.4);background:rgba(245,158,11,0.1);color:${P.amber}}

/* ── Queue / Vitals ────────────────────────────────────────── */
.queue-item{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;margin-bottom:6px;
  background:rgba(16,38,72,0.4);border:1px solid ${P.border};transition:all .2s}
.queue-item:hover{border-color:${P.borderGlow};background:rgba(16,38,72,0.6);transform:translateX(4px)}
.queue-num{width:28px;height:28px;border-radius:8px;background:linear-gradient(135deg,${P.accent},${P.violet});
  display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;flex-shrink:0}
.vitals-row{display:flex;gap:8px;flex-wrap:wrap}
.vital-card{flex:1;min-width:80px;background:rgba(16,38,72,0.5);border:1px solid ${P.border};border-radius:10px;padding:10px;text-align:center;
  transition:transform .2s}.vital-card:hover{transform:scale(1.05)}
.vital-val{font-size:18px;font-weight:700;font-family:'JetBrains Mono',monospace}
.vital-unit{font-size:10px;color:${P.textMuted}}
.vital-label{font-size:10px;color:${P.textMuted};margin-top:2px}

/* ── Command Palette ───────────────────────────────────────── */
.command-overlay{position:fixed;inset:0;z-index:220;background:rgba(2,8,20,0.72);backdrop-filter:blur(18px);
  display:flex;justify-content:center;align-items:flex-start;padding:72px 16px 24px}
.command-modal{width:min(760px,100%);background:rgba(5,13,26,0.96);border:1px solid rgba(56,130,246,0.28);
  border-radius:22px;overflow:hidden;box-shadow:0 24px 80px rgba(2,8,20,0.55);animation:modalIn .4s cubic-bezier(.2,.9,.3,1) forwards}
.command-modal-head{padding:18px 20px;border-bottom:1px solid ${P.border};display:flex;align-items:center;justify-content:space-between;gap:12px}
.command-input-wrap{padding:14px 18px;border-bottom:1px solid ${P.border}}
.command-input{width:100%;border:1px solid rgba(56,130,246,0.18);background:rgba(16,38,72,0.32);color:${P.text};
  border-radius:14px;padding:14px 16px;font-size:14px;outline:none;font-family:inherit}
.command-input:focus{border-color:${P.borderGlow}}
.command-list{max-height:420px;overflow-y:auto;padding:10px}
.command-item{width:100%;background:transparent;border:1px solid transparent;border-radius:14px;padding:12px 14px;
  text-align:left;display:grid;grid-template-columns:1fr auto;gap:10px;align-items:center;cursor:pointer;color:inherit}
.command-item:hover{background:rgba(56,130,246,0.08);border-color:rgba(56,130,246,0.18)}
.command-title{font-size:13px;font-weight:700}
.command-desc{font-size:12px;color:${P.textMuted};margin-top:4px;line-height:1.5}
.command-empty{padding:28px 12px;text-align:center;color:${P.textMuted};font-size:13px}

/* ── Login Page ────────────────────────────────────────────── */
.login-container{min-height:100vh;display:flex;align-items:center;justify-content:center;position:relative;z-index:1}
.login-card{width:min(440px,90%);background:${P.surface};border:1px solid ${P.border};border-radius:24px;
  padding:40px;backdrop-filter:blur(24px) saturate(180%);
  box-shadow:0 32px 80px rgba(0,0,0,0.5);animation:modalIn .6s cubic-bezier(.2,.9,.3,1) forwards}
.login-logo{text-align:center;margin-bottom:32px}

/* ── Triage colors ─────────────────────────────────────────── */
.triage-red{border-left:3px solid ${P.rose}}.triage-orange{border-left:3px solid ${P.amber}}.triage-green{border-left:3px solid ${P.emerald}}

/* ── Doctor Card ───────────────────────────────────────────── */
.doctor-card{background:rgba(10,22,44,0.72);border:1px solid ${P.border};border-radius:16px;padding:20px;
  transition:transform .3s,box-shadow .3s,border-color .3s}
.doctor-card:hover{transform:perspective(800px) rotateY(2deg) translateY(-4px);
  border-color:${P.borderGlow};box-shadow:0 16px 48px rgba(56,130,246,0.15)}

/* ── Pipeline Steps ────────────────────────────────────────── */
.pipeline{display:flex;gap:2px;margin-bottom:20px}
.pipeline-step{flex:1;padding:10px 16px;text-align:center;font-size:12px;font-weight:600;cursor:pointer;
  background:rgba(16,38,72,0.4);border:1px solid ${P.border};transition:all .2s;position:relative}
.pipeline-step:first-child{border-radius:10px 0 0 10px}.pipeline-step:last-child{border-radius:0 10px 10px 0}
.pipeline-step.active{background:linear-gradient(135deg,rgba(56,130,246,0.3),rgba(139,92,246,0.2));
  border-color:${P.accent};color:#fff;box-shadow:0 0 16px ${P.accentGlow}}
.pipeline-step:hover:not(.active){background:rgba(56,130,246,0.1)}
.pipeline-count{font-size:18px;font-weight:700;display:block;margin-bottom:2px}

/* ── Staggered Cascade Animation ───────────────────────────── */
@keyframes cascadeIn{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}
.cascade>*{animation:cascadeIn .4s ease forwards;opacity:0}
.cascade>*:nth-child(1){animation-delay:.05s}.cascade>*:nth-child(2){animation-delay:.1s}
.cascade>*:nth-child(3){animation-delay:.15s}.cascade>*:nth-child(4){animation-delay:.2s}
.cascade>*:nth-child(5){animation-delay:.25s}.cascade>*:nth-child(6){animation-delay:.3s}
.cascade>*:nth-child(7){animation-delay:.35s}.cascade>*:nth-child(8){animation-delay:.4s}
.cascade>*:nth-child(9){animation-delay:.45s}.cascade>*:nth-child(10){animation-delay:.5s}

/* ── Page Transition ───────────────────────────────────────── */
@keyframes slideInUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}
.slide-in{animation:slideInUp .4s ease forwards}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}.live-dot{animation:pulse 1.5s ease-in-out infinite}

/* ── Alert Items ───────────────────────────────────────────── */
.alert-item{display:flex;align-items:flex-start;gap:10px;padding:10px 0;border-bottom:1px solid ${P.border}}
.alert-item:last-child{border-bottom:none}
.alert-dot{width:8px;height:8px;border-radius:50%;flex-shrink:0;margin-top:4px}

/* ── Scrollbar ─────────────────────────────────────────────── */
::-webkit-scrollbar{width:4px}::-webkit-scrollbar-track{background:transparent}
::-webkit-scrollbar-thumb{background:rgba(56,130,246,0.2);border-radius:4px}

/* ── Toast Notifications ───────────────────────────────────── */
.toast-container{position:fixed;top:80px;right:24px;z-index:300;display:flex;flex-direction:column;gap:8px}
.toast{padding:12px 20px;border-radius:12px;font-size:13px;font-weight:500;
  backdrop-filter:blur(20px);border:1px solid;min-width:280px;
  animation:toastIn .3s ease forwards,toastOut .3s ease 3s forwards;box-shadow:0 8px 32px rgba(0,0,0,0.3)}
@keyframes toastIn{from{opacity:0;transform:translateX(60px)}to{opacity:1;transform:translateX(0)}}
@keyframes toastOut{from{opacity:1}to{opacity:0;transform:translateX(60px)}}
.toast-success{background:rgba(16,185,129,0.15);border-color:rgba(16,185,129,0.4);color:${P.emerald}}
.toast-error{background:rgba(244,63,94,0.15);border-color:rgba(244,63,94,0.4);color:${P.rose}}
.toast-info{background:rgba(56,130,246,0.15);border-color:rgba(56,130,246,0.4);color:${P.accent}}

/* ── Responsive ────────────────────────────────────────────── */
@media(max-width:1200px){.stats-grid{grid-template-columns:repeat(2,1fr)}.grid-2,.grid-3,.command-shell{grid-template-columns:1fr}.form-row{grid-template-columns:1fr}}
@media(max-width:768px){.sidebar{transform:translateX(-260px)}.main{margin-left:0}.stats-grid{grid-template-columns:1fr 1fr}
  .pulse-grid,.action-grid{grid-template-columns:1fr}.forecast-track{grid-template-columns:repeat(3,1fr);height:auto}
  .topbar{padding:0 16px}.content{padding:18px 16px}}
`;

/* ═══════════════════════════════════════════════════════════════════════════
   NAV DATA
   ═══════════════════════════════════════════════════════════════════════════ */
const navItems=[
  {icon:"⬛",label:"Dashboard",id:"dashboard"},{icon:"👥",label:"Patients",id:"patients"},
  {icon:"👨‍⚕️",label:"Doctors",id:"doctors"},{icon:"📅",label:"Appointments",id:"appointments"},
  {icon:"🏥",label:"OPD",id:"opd"},{icon:"🛏️",label:"IPD / Wards",id:"ipd"},
  {icon:"🧪",label:"Laboratory",id:"lab"},{icon:"💊",label:"Pharmacy",id:"pharmacy"},
  {icon:"🧾",label:"Billing",id:"billing"},{icon:"🚨",label:"Emergency",id:"emergency"},
];
const navItems2=[{icon:"📊",label:"Analytics",id:"reports"},{icon:"⚙️",label:"Settings",id:"settings"}];

/* ═══════════════════════════════════════════════════════════════════════════
   UTILITY COMPONENTS
   ═══════════════════════════════════════════════════════════════════════════ */
function Counter({target}){const[v,setV]=useState(0);useEffect(()=>{let s=0;const step=Math.ceil(target/60);
  const t=setInterval(()=>{s+=step;if(s>=target){setV(target);clearInterval(t)}else setV(s)},16);return()=>clearInterval(t)},[target]);return<>{v.toLocaleString()}</>}

function StatusBadge({s}){const m={IPD:"badge-rose",OPD:"badge-blue",Discharged:"badge-green",admitted:"badge-rose",
  completed:"badge-green",pending:"badge-amber",confirmed:"badge-blue","in-progress":"badge-violet",cancelled:"badge-gray","no-show":"badge-gray",
  Active:"badge-green",Inactive:"badge-gray",ordered:"badge-amber",sample_collected:"badge-blue",processing:"badge-violet",
  paid:"badge-green",partial:"badge-amber",draft:"badge-gray",triaged:"badge-amber",under_treatment:"badge-rose",stabilized:"badge-blue",
  available:"badge-green",occupied:"badge-rose",maintenance:"badge-amber",reserved:"badge-violet"};
  return<span className={`badge ${m[s]||"badge-gray"}`}>{s}</span>}

function Sparkline({data,color}){const max=Math.max(...data),min=Math.min(...data),W=80,H=30;
  const pts=data.map((v,i)=>`${(i/(data.length-1))*W},${H-((v-min)/(max-min||1))*H}`).join(" ");
  return<svg width={W} height={H} style={{overflow:"visible"}}><polyline points={pts} fill="none" stroke={color} strokeWidth="2" style={{filter:`drop-shadow(0 0 4px ${color})`}}/></svg>}

function DonutChart({data}){const total=data.reduce((s,d)=>s+d.val,0);let off=0;const r=56,cx=70,cy=70,circ=2*Math.PI*r;
  const segs=data.map(d=>{const dash=(d.val/total)*circ;const seg={...d,dash,gap:circ-dash,offset:off};off+=dash;return seg});
  return<div className="donut-container"><svg className="donut-svg" width="140" height="140" viewBox="0 0 140 140">
    <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(56,130,246,0.1)" strokeWidth="16"/>
    {segs.map((s,i)=><circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={s.color} strokeWidth="16"
      strokeDasharray={`${s.dash} ${s.gap}`} strokeDashoffset={-s.offset} strokeLinecap="round" style={{transition:"stroke-dasharray 1s ease"}}/>)}
  </svg><div className="donut-center"><div style={{fontSize:22,fontWeight:700}}>{total}</div>
    <div style={{fontSize:10,color:P.textMuted}}>TOTAL</div></div></div>}

/* ═══════════════════════════════════════════════════════════════════════════
   TOAST SYSTEM
   ═══════════════════════════════════════════════════════════════════════════ */
let toastId=0;
function useToasts(){const[toasts,setToasts]=useState([]);
  const add=useCallback((msg,type="success")=>{const id=++toastId;setToasts(p=>[...p,{id,msg,type}]);
    setTimeout(()=>setToasts(p=>p.filter(t=>t.id!==id)),3500)},[]);
  return{toasts,toast:add}}

function ToastContainer({toasts}){return<div className="toast-container">
  {toasts.map(t=><div key={t.id} className={`toast toast-${t.type}`}>{t.msg}</div>)}</div>}

/* ═══════════════════════════════════════════════════════════════════════════
   MODAL COMPONENT
   ═══════════════════════════════════════════════════════════════════════════ */
function Modal({open,onClose,title,children,footer,wide}){if(!open)return null;
  return<div className="modal-overlay" onClick={onClose}><div className={`modal-box ${wide?"":"" }`}
    style={wide?{width:"min(860px,95%)"}:{}} onClick={e=>e.stopPropagation()}>
    <div className="modal-header"><div style={{fontSize:16,fontWeight:700}}>{title}</div>
      <button className="btn btn-ghost" onClick={onClose} style={{padding:"4px 10px",fontSize:12}}>✕</button></div>
    <div className="modal-body">{children}</div>
    {footer&&<div className="modal-footer">{footer}</div>}
  </div></div>}

/* ═══════════════════════════════════════════════════════════════════════════
   AUTH HELPERS
   ═══════════════════════════════════════════════════════════════════════════ */
function getAuth(){try{const d=localStorage.getItem("hms_auth");return d?JSON.parse(d):null}catch{return null}}
function setAuth(data){localStorage.setItem("hms_auth",JSON.stringify(data))}
function clearAuth(){localStorage.removeItem("hms_auth")}
function authHeader(){const a=getAuth();return a?.token?{Authorization:`Bearer ${a.token}`}:{}}

const api={
  get:(url)=>API.get(url,{headers:authHeader()}),
  post:(url,data)=>API.post(url,data,{headers:authHeader()}),
  put:(url,data)=>API.put(url,data,{headers:authHeader()}),
  del:(url)=>API.delete(url,{headers:authHeader()}),
};

/* ═══════════════════════════════════════════════════════════════════════════
   LOGIN PAGE
   ═══════════════════════════════════════════════════════════════════════════ */
function LoginPage({onLogin}){
  const[email,setEmail]=useState("admin@medicore.com");
  const[password,setPassword]=useState("admin123");
  const[loading,setLoading]=useState(false);
  const[error,setError]=useState("");

  const handleSubmit=async(e)=>{e.preventDefault();setLoading(true);setError("");
    try{const res=await API.post("/auth/login",{email,password});
      setAuth({token:res.data.token,user:res.data.user});onLogin(res.data.user);
    }catch(err){setError(err.response?.data?.message||"Login failed")}finally{setLoading(false)}};

  return<div className="login-container"><div className="login-card">
    <div className="login-logo"><div className="logo-icon" style={{width:56,height:56,borderRadius:16,fontSize:28,margin:"0 auto 16px"}}>🏥</div>
      <div style={{fontSize:28,fontWeight:700}}>MediCore</div>
      <div style={{fontSize:12,color:P.textMuted,letterSpacing:3,textTransform:"uppercase",marginTop:4}}>Hospital Management System</div></div>
    {error&&<div style={{background:"rgba(244,63,94,0.1)",border:"1px solid rgba(244,63,94,0.3)",borderRadius:10,padding:"10px 14px",marginBottom:16,fontSize:13,color:P.rose}}>{error}</div>}
    <form onSubmit={handleSubmit}>
      <div className="form-group"><label className="form-label">Email</label>
        <input className="form-input" type="email" value={email} onChange={e=>setEmail(e.target.value)} required/></div>
      <div className="form-group"><label className="form-label">Password</label>
        <input className="form-input" type="password" value={password} onChange={e=>setPassword(e.target.value)} required/></div>
      <button className="btn btn-primary" type="submit" style={{width:"100%",justifyContent:"center",padding:"12px",marginTop:8}} disabled={loading}>
        {loading?"Signing in...":"Sign In"}</button>
    </form>
    <div style={{textAlign:"center",marginTop:20,fontSize:12,color:P.textMuted}}>
      Demo: admin@medicore.com / admin123</div>
  </div></div>}

/* ═══════════════════════════════════════════════════════════════════════════
   MAIN APP
   ═══════════════════════════════════════════════════════════════════════════ */
export default function HospitalDashboard(){
  const[user,setUser]=useState(()=>getAuth()?.user||null);
  const[page,setPage]=useState("dashboard");
  const[now,setNow]=useState(new Date());
  const[cmdOpen,setCmdOpen]=useState(false);
  const[cmdQ,setCmdQ]=useState("");
  const{toasts,toast}=useToasts();
  const[backendState,setBackendState]=useState({connected:false,loading:true,message:"Connecting...",lastSync:null});
  const[dashData,setDashData]=useState(null);

  useEffect(()=>{const t=setInterval(()=>setNow(new Date()),1000);return()=>clearInterval(t)},[]);

  // Keyboard shortcut
  useEffect(()=>{const h=e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){e.preventDefault();setCmdOpen(p=>!p)}
    if(e.key==="Escape"){setCmdOpen(false);setCmdQ("")}};window.addEventListener("keydown",h);return()=>window.removeEventListener("keydown",h)},[]);

  // Dashboard sync
  useEffect(()=>{if(!user)return;let ignore=false;
    const sync=async()=>{setBackendState(p=>({...p,loading:true}));
      const[health,overview]=await Promise.allSettled([api.get("/health"),api.get("/dashboard/overview")]);
      if(ignore)return;
      const ok=health.status==="fulfilled"&&health.value.data?.status==="ok";
      if(overview.status==="fulfilled")setDashData(overview.value.data);
      setBackendState({connected:ok,loading:false,lastSync:ok?health.value.data?.timestamp:null,
        message:ok?"Backend connected":"Backend unreachable"})};
    sync();const t=setInterval(sync,30000);return()=>{ignore=true;clearInterval(t)}},[user]);

  const handleLogin=(u)=>{setUser(u);toast("Welcome back, "+u.name,"success")};
  const handleLogout=()=>{clearAuth();setUser(null);setPage("dashboard")};
  const navTo=(id)=>{setPage(id);setCmdOpen(false);setCmdQ("");window.scrollTo({top:0,behavior:"smooth"})};

  if(!user)return<><style>{css}</style><div className="grid-bg"/><div className="orb" style={{width:300,height:300,background:P.accent,top:-50,left:200,opacity:.06}}/>
    <div className="orb" style={{width:200,height:200,background:P.violet,bottom:100,right:200,opacity:.07,animationDelay:"3s"}}/>
    <LoginPage onLogin={handleLogin}/><ToastContainer toasts={toasts}/></>;

  const backendColor=backendState.loading?P.amber:backendState.connected?P.emerald:P.rose;
  const summary=dashData?.summary||{totalPatients:0,activePatients:0,newThisWeek:0};
  const cc=dashData?.commandCenter||{spotlight:{title:"Loading...",message:"",confidence:0,tone:"violet"},pulse:[],insights:[],forecast:[],quickActions:[]};

  const allCommands=[...navItems,...navItems2].map(n=>({id:n.id,title:n.label,description:`Open ${n.label}`,target:n.id,badge:"Navigation"}))
    .filter(c=>!cmdQ||`${c.title} ${c.description}`.toLowerCase().includes(cmdQ.toLowerCase()));

  return<><style>{css}</style>
    <div className="grid-bg"/>
    <div className="orb" style={{width:300,height:300,background:P.accent,top:-50,left:200,opacity:.06}}/>
    <div className="orb" style={{width:200,height:200,background:P.violet,bottom:100,right:200,opacity:.07,animationDelay:"3s"}}/>
    <div className="orb" style={{width:150,height:150,background:P.emerald,top:"40%",left:"40%",opacity:.04,animationDelay:"6s"}}/>

    {/* SIDEBAR */}
    <aside className="sidebar">
      <div className="logo-area"><div className="logo-icon">🏥</div><div><div className="logo-text">Hospital Managment</div><div className="logo-sub">HMS v3.0</div></div></div>
      <div className="nav-section">
        <div className="nav-label">Main</div>
        {navItems.map(n=><div key={n.id} className={`nav-item ${page===n.id?"active":""}`} onClick={()=>navTo(n.id)}>
          <span style={{fontSize:16}}>{n.icon}</span><span>{n.label}</span></div>)}
        <div className="nav-label" style={{marginTop:16}}>System</div>
        {navItems2.map(n=><div key={n.id} className={`nav-item ${page===n.id?"active":""}`} onClick={()=>navTo(n.id)}>
          <span style={{fontSize:16}}>{n.icon}</span><span>{n.label}</span></div>)}
      </div>
      <div style={{padding:"0 12px"}}>
        <div style={{background:"rgba(56,130,246,0.08)",border:`1px solid ${P.border}`,borderRadius:12,padding:"10px 12px",display:"flex",alignItems:"center",gap:10}}>
          <div className="avatar">{user.name?.charAt(0)}</div>
          <div style={{flex:1}}><div style={{fontSize:13,fontWeight:600}}>{user.name}</div><div style={{fontSize:11,color:P.textMuted}}>{user.role}</div></div>
          <button onClick={handleLogout} style={{background:"none",border:"none",color:P.textMuted,cursor:"pointer",fontSize:16}} title="Logout">⏻</button>
        </div>
      </div>
    </aside>

    {/* MAIN */}
    <div className="main">
      <header className="topbar">
        <div><div className="topbar-title">{[...navItems,...navItems2].find(n=>n.id===page)?.label||"Dashboard"}</div>
          <div className="topbar-sub">{now.toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long",year:"numeric"})} · <span style={{fontFamily:"'JetBrains Mono'",color:P.accent}}>{now.toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit",second:"2-digit"})}</span></div>
        </div>
        <div className="search-bar"><span style={{color:P.textMuted}}>🔍</span><input placeholder="Search..." onFocus={()=>setCmdOpen(true)} readOnly/></div>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <button className="btn btn-ghost" onClick={()=>setCmdOpen(true)} style={{padding:"8px 12px",fontSize:12}}>⌘K</button>
          <div style={{display:"flex",alignItems:"center",gap:4,padding:"4px 10px",background:`${backendColor}18`,border:`1px solid ${backendColor}40`,borderRadius:8,fontSize:11,color:backendColor}}>
            <span className="live-dot" style={{width:6,height:6,borderRadius:"50%",background:backendColor,display:"block"}}/>
            {backendState.loading?"SYNCING":backendState.connected?"ONLINE":"OFFLINE"}</div>
          <div className="avatar">{user.name?.charAt(0)}</div>
        </div>
      </header>

      <div className="content slide-in" key={page}>
        {page==="dashboard"&&<DashboardView summary={summary} cc={cc} navTo={navTo} openCmd={()=>setCmdOpen(true)} recentPatients={dashData?.recentPatients||[]}/>}
        {page==="patients"&&<PatientsView toast={toast}/>}
        {page==="doctors"&&<DoctorsView toast={toast}/>}
        {page==="appointments"&&<AppointmentsView toast={toast}/>}
        {page==="opd"&&<OPDView toast={toast}/>}
        {page==="ipd"&&<IPDView toast={toast}/>}
        {page==="lab"&&<LabView toast={toast}/>}
        {page==="pharmacy"&&<PharmacyView toast={toast}/>}
        {page==="billing"&&<BillingView toast={toast}/>}
        {page==="emergency"&&<EmergencyView toast={toast}/>}
        {page==="reports"&&<AnalyticsView/>}
        {page==="settings"&&<SettingsView user={user}/>}
      </div>
    </div>

    {cmdOpen&&<div className="command-overlay" onClick={()=>setCmdOpen(false)}>
      <div className="command-modal slide-in" onClick={e=>e.stopPropagation()}>
        <div className="command-modal-head"><div><div style={{fontSize:14,fontWeight:700}}>⌘ Smart Palette</div></div>
          <button className="btn btn-ghost" style={{padding:"6px 10px",fontSize:11}} onClick={()=>setCmdOpen(false)}>Esc</button></div>
        <div className="command-input-wrap"><input autoFocus className="command-input" placeholder="Search..." value={cmdQ} onChange={e=>setCmdQ(e.target.value)}/></div>
        <div className="command-list">{allCommands.length?allCommands.map(c=><button key={c.id} className="command-item" onClick={()=>navTo(c.target)}>
          <div><div className="command-title">{c.title}</div><div className="command-desc">{c.description}</div></div>
          <span className="badge badge-gray">{c.badge}</span></button>):<div className="command-empty">No results</div>}</div>
      </div></div>}

    <ToastContainer toasts={toasts}/>
  </>;
}

/* ═══════════════════════════════════════════════════════════════════════════
   DASHBOARD VIEW 
   ═══════════════════════════════════════════════════════════════════════════ */
function DashboardView({summary,cc,navTo,openCmd,recentPatients}){
  const donutData=[{val:34,color:P.rose,label:"Occupied"},{val:16,color:P.emerald,label:"Available"},{val:5,color:P.amber,label:"Maint."}];
  const barData=[68,82,55,93,74,88,72];const barLabels=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];const maxB=Math.max(...barData);
  return<>
    <div className="stats-grid cascade">
      {[{icon:"👥",color:"blue",label:"Total Patients",val:summary.totalPatients,ch:`+${summary.newThisWeek} this week`,trend:[30,45,38,55,48,62,58],col:P.accent},
        {icon:"🟢",color:"emerald",label:"Active Patients",val:summary.activePatients,ch:"healthy",trend:[28,31,29,33,30,32,34],col:P.emerald},
        {icon:"📅",color:"emerald",label:"Appointments",val:cc.pulse.find(p=>p.id==="appointments")?.value||"0",ch:"today",trend:[90,110,98,120,105,115,128],col:P.emerald},
        {icon:"💰",color:"amber",label:"Revenue",val:cc.pulse.find(p=>p.id==="collections")?.value||"₹0",ch:"today",trend:[60,72,65,80,74,82,84],col:P.amber},
      ].map((s,i)=><div key={i} className={`stat-card ${s.color}`}>
        <div className={`stat-icon ${s.color}`}>{s.icon}</div>
        <div className="stat-value">{typeof s.val==="number"?<Counter target={s.val}/>:s.val}</div>
        <div className="stat-label">{s.label}</div>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginTop:10}}>
          <div className="stat-change up">▲ {s.ch}</div><Sparkline data={s.trend} color={s.col}/></div>
      </div>)}
    </div>

    {/* Command Center */}
    <div className="command-shell">
      <div className="panel"><div className="panel-header"><div className="panel-title">🧠 Smart Command Center</div><span className="badge badge-violet">LIVE</span></div>
        <div className="panel-body">
          <div className="spotlight-card"><div className="spotlight-kicker">Hospital Pulse</div>
            <div className="spotlight-title">{cc.spotlight.title}</div>
            <div className="spotlight-message">{cc.spotlight.message}</div>
            <div className="spotlight-meta"><span className="badge badge-blue">Confidence {cc.spotlight.confidence}%</span></div></div>
          <div className="pulse-grid">{cc.pulse.map(m=>{const tc=toneMap[m.tone]||P.accent;return<div key={m.id} className="pulse-card" style={{borderColor:`${tc}44`}}>
            <div className="pulse-label">{m.label}</div><div className="pulse-value" style={{color:tc}}>{m.value}</div>
            <div className="pulse-detail">{m.detail}</div></div>})}</div>
          <div className="insight-list">{cc.insights.map(ins=>{const bc=sevBadge[ins.severity]||"badge-gray";const tc=toneMap[ins.severity==="critical"?"rose":ins.severity==="warning"?"amber":"emerald"]||P.accent;
            return<div key={ins.id} className="insight-card" style={{borderColor:`${tc}3a`}}>
              <span className="insight-dot" style={{color:tc,background:tc}}/><div><div className="insight-title">{ins.title}</div><div className="insight-desc">{ins.description}</div></div>
              <div style={{display:"grid",justifyItems:"end",gap:10}}><span className={`badge ${bc}`}>{ins.severity}</span>
                <button className="btn btn-ghost" style={{padding:"6px 10px",fontSize:11}} onClick={()=>navTo(ins.target)}>{ins.actionLabel}</button></div></div>})}</div>
        </div></div>
      <div className="command-stack">
        <div className="panel"><div className="panel-header"><div className="panel-title">📡 Load Forecast</div><span className="badge badge-blue">6h</span></div>
          <div className="panel-body"><div className="forecast-track">{cc.forecast.map(s=>{const tc=toneMap[s.tone]||P.accent;
            return<div key={s.label} className="forecast-col"><div className="forecast-load" style={{color:tc}}>{s.load}%</div>
              <div className="forecast-meter"><div className="forecast-fill" style={{height:`${s.load}%`,background:`linear-gradient(to top,${tc},rgba(255,255,255,0.9))`}}/></div>
              <div className="forecast-label">{s.label}</div></div>})}</div></div></div>
        <div className="panel"><div className="panel-header"><div className="panel-title">⚡ Quick Actions</div>
          <button className="btn btn-ghost" style={{padding:"5px 10px",fontSize:11}} onClick={openCmd}>⌘K</button></div>
          <div className="panel-body"><div className="action-grid">{cc.quickActions.map(a=>{const tc=toneMap[a.accent]||P.accent;
            return<div key={a.id} className="action-card" style={{borderColor:`${tc}44`}}>
              <div><div className="action-title" style={{color:tc}}>{a.label}</div><div className="action-desc">{a.description}</div></div>
              <button className="btn btn-primary" onClick={()=>navTo(a.target)}>Open</button></div>})}</div></div></div>
      </div>
    </div>

    <div className="grid-2">
      <div className="panel"><div className="panel-header"><div className="panel-title">📈 Weekly OPD</div><span className="badge badge-blue">This Week</span></div>
        <div className="panel-body"><div className="bar-chart">{barData.map((v,i)=><div key={i} className="bar-col">
          <div style={{fontSize:11,color:P.textMuted,fontFamily:"'JetBrains Mono'"}}>{v}</div>
          <div className="bar-fill" style={{height:`${(v/maxB)*90}px`}}/><div className="bar-label">{barLabels[i]}</div></div>)}</div></div></div>
      <div className="panel"><div className="panel-header"><div className="panel-title">🛏️ Bed Status</div></div>
        <div className="panel-body"><DonutChart data={donutData}/>
          <div style={{display:"flex",justifyContent:"center",gap:16,marginTop:14}}>
            {donutData.map((d,i)=><div key={i} style={{display:"flex",alignItems:"center",gap:5,fontSize:11}}>
              <div style={{width:8,height:8,borderRadius:2,background:d.color}}/><span style={{color:P.textMuted}}>{d.label}</span><span style={{fontWeight:700}}>{d.val}</span></div>)}</div></div></div>
    </div>

    <div className="panel"><div className="panel-header"><div className="panel-title">🧑‍🤝‍🧑 Recent Patients</div></div>
      <table className="data-table"><thead><tr><th>Patient</th><th>Contact</th><th>Registered By</th><th>Status</th></tr></thead>
        <tbody className="cascade">{recentPatients.length?recentPatients.map(p=><tr key={p.id}><td><div style={{fontWeight:600}}>{p.name}</div>
          <div style={{fontSize:11,color:P.textMuted}}>{p.id} · Age {p.age}</div></td><td style={{fontSize:12,color:P.textMuted}}>{p.phone}</td>
          <td style={{fontSize:12}}>{p.registeredBy}</td><td><StatusBadge s={p.status}/></td></tr>):
          <tr><td colSpan="4" style={{textAlign:"center",color:P.textMuted}}>No patients yet. Run the seeder first.</td></tr>}</tbody></table></div>
  </>;
}

/* ═══════════════════════════════════════════════════════════════════════════
   PATIENTS VIEW — Full CRUD
   ═══════════════════════════════════════════════════════════════════════════ */
function PatientsView({toast}){
  const[patients,setPatients]=useState([]);const[loading,setLoading]=useState(true);const[modalOpen,setModalOpen]=useState(false);
  const[search,setSearch]=useState("");const[form,setForm]=useState({name:"",dob:"",gender:"male",bloodGroup:"A+",phone:"",email:"",allergies:"",chronicConditions:""});

  const load=useCallback(async()=>{setLoading(true);try{const r=await api.get(`/patients?search=${search}`);setPatients(r.data.patients||[])}catch{}finally{setLoading(false)}},[search]);
  useEffect(()=>{load()},[load]);

  const handleSubmit=async()=>{try{
    await api.post("/patients",{...form,allergies:form.allergies?form.allergies.split(",").map(s=>s.trim()):[],chronicConditions:form.chronicConditions?form.chronicConditions.split(",").map(s=>s.trim()):[]});
    toast("Patient registered successfully");setModalOpen(false);setForm({name:"",dob:"",gender:"male",bloodGroup:"A+",phone:"",email:"",allergies:"",chronicConditions:""});load();
  }catch(e){toast(e.response?.data?.message||"Error","error")}};

  return<>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
      <div><div style={{fontSize:22,fontWeight:700}}>👥 Patient Management</div>
        <div style={{fontSize:12,color:P.textMuted,marginTop:2}}>{patients.length} patients found</div></div>
      <button className="btn btn-primary" onClick={()=>setModalOpen(true)}>+ Register Patient</button></div>
    <div style={{marginBottom:16}}><input className="form-input" placeholder="Search by name, ID, or phone..." value={search} onChange={e=>setSearch(e.target.value)} style={{maxWidth:400}}/></div>
    <div className="panel"><div className="panel-header"><div className="panel-title">All Patients</div></div>
      <table className="data-table"><thead><tr><th>ID</th><th>Name</th><th>Age</th><th>Gender</th><th>Blood</th><th>Phone</th><th>Status</th></tr></thead>
        <tbody className="cascade">{loading?<tr><td colSpan="7" style={{textAlign:"center",color:P.textMuted}}>Loading...</td></tr>:
          patients.map(p=><tr key={p._id}><td><span style={{fontFamily:"'JetBrains Mono'",fontSize:12,color:P.accent}}>{p.patientId}</span></td>
            <td style={{fontWeight:600}}>{p.name}</td><td>{p.dob?Math.floor((Date.now()-new Date(p.dob))/(365.25*24*60*60*1000)):"-"}</td>
            <td>{p.gender}</td><td><span className="badge badge-violet">{p.bloodGroup}</span></td><td style={{color:P.textMuted}}>{p.phone}</td>
            <td><StatusBadge s={p.isActive?"Active":"Inactive"}/></td></tr>)}</tbody></table></div>

    <Modal open={modalOpen} onClose={()=>setModalOpen(false)} title="Register New Patient"
      footer={<><button className="btn btn-ghost" onClick={()=>setModalOpen(false)}>Cancel</button>
        <button className="btn btn-primary" onClick={handleSubmit}>Register</button></>}>
      <div className="form-row"><div className="form-group"><label className="form-label">Full Name *</label>
        <input className="form-input" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></div>
        <div className="form-group"><label className="form-label">Date of Birth *</label>
          <input className="form-input" type="date" value={form.dob} onChange={e=>setForm({...form,dob:e.target.value})}/></div></div>
      <div className="form-row"><div className="form-group"><label className="form-label">Gender *</label>
        <select className="form-select" value={form.gender} onChange={e=>setForm({...form,gender:e.target.value})}>
          <option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select></div>
        <div className="form-group"><label className="form-label">Blood Group</label>
          <select className="form-select" value={form.bloodGroup} onChange={e=>setForm({...form,bloodGroup:e.target.value})}>
            {["A+","A-","B+","B-","AB+","AB-","O+","O-"].map(b=><option key={b} value={b}>{b}</option>)}</select></div></div>
      <div className="form-row"><div className="form-group"><label className="form-label">Phone *</label>
        <input className="form-input" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></div>
        <div className="form-group"><label className="form-label">Email</label>
          <input className="form-input" type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></div></div>
      <div className="form-group"><label className="form-label">Allergies (comma-separated)</label>
        <input className="form-input" value={form.allergies} onChange={e=>setForm({...form,allergies:e.target.value})} placeholder="e.g. Penicillin, Sulfa"/></div>
      <div className="form-group"><label className="form-label">Chronic Conditions (comma-separated)</label>
        <input className="form-input" value={form.chronicConditions} onChange={e=>setForm({...form,chronicConditions:e.target.value})} placeholder="e.g. Diabetes, Hypertension"/></div>
    </Modal>
  </>;
}

/* ═══════════════════════════════════════════════════════════════════════════
   DOCTORS VIEW
   ═══════════════════════════════════════════════════════════════════════════ */
function DoctorsView({toast}){
  const[doctors,setDoctors]=useState([]);const[loading,setLoading]=useState(true);const[modalOpen,setModalOpen]=useState(false);
  const[form,setForm]=useState({name:"",email:"",phone:"",specialization:"",department:"",experience:"",consultationFee:"",licenseNo:""});

  const load=useCallback(async()=>{setLoading(true);try{const r=await api.get("/doctors");setDoctors(r.data.doctors||[])}catch{}finally{setLoading(false)}},[]);
  useEffect(()=>{load()},[load]);

  const handleSubmit=async()=>{try{await api.post("/doctors",form);toast("Doctor added successfully");setModalOpen(false);
    setForm({name:"",email:"",phone:"",specialization:"",department:"",experience:"",consultationFee:"",licenseNo:""});load();
  }catch(e){toast(e.response?.data?.message||"Error","error")}};

  return<>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
      <div><div style={{fontSize:22,fontWeight:700}}>👨‍⚕️ Doctor Management</div>
        <div style={{fontSize:12,color:P.textMuted,marginTop:2}}>{doctors.length} doctors registered</div></div>
      <button className="btn btn-primary" onClick={()=>setModalOpen(true)}>+ Add Doctor</button></div>

    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(300px,1fr))",gap:16}} className="cascade">
      {loading?<div style={{color:P.textMuted}}>Loading...</div>:doctors.map(d=><div key={d._id} className="doctor-card">
        <div style={{display:"flex",gap:14,alignItems:"center",marginBottom:14}}>
          <div className="avatar" style={{width:48,height:48,fontSize:18}}>{d.userId?.name?.charAt(0)||"D"}</div>
          <div><div style={{fontWeight:700,fontSize:15}}>{d.userId?.name}</div>
            <div style={{fontSize:12,color:P.textMuted}}>{d.specialization} · {d.department}</div></div></div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:12}}>
          <div style={{background:"rgba(16,38,72,0.5)",borderRadius:8,padding:"8px 10px",textAlign:"center"}}>
            <div style={{fontSize:16,fontWeight:700,color:P.accent}}>{d.experience||0}y</div><div style={{fontSize:10,color:P.textMuted}}>Experience</div></div>
          <div style={{background:"rgba(16,38,72,0.5)",borderRadius:8,padding:"8px 10px",textAlign:"center"}}>
            <div style={{fontSize:16,fontWeight:700,color:P.emerald}}>₹{d.consultationFee}</div><div style={{fontSize:10,color:P.textMuted}}>Fee</div></div></div>
        <div style={{display:"flex",gap:4,flexWrap:"wrap"}}>{(d.qualifications||[]).map((q,i)=><span key={i} className="badge badge-blue">{q}</span>)}</div>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:12}}>
          <div style={{fontSize:12,color:P.textMuted}}>⭐ {(d.avgRating||0).toFixed(1)} ({d.totalReviews||0})</div>
          <StatusBadge s={d.isAvailable?"Active":"Inactive"}/></div>
      </div>)}</div>

    <Modal open={modalOpen} onClose={()=>setModalOpen(false)} title="Add New Doctor"
      footer={<><button className="btn btn-ghost" onClick={()=>setModalOpen(false)}>Cancel</button>
        <button className="btn btn-primary" onClick={handleSubmit}>Add Doctor</button></>}>
      <div className="form-row"><div className="form-group"><label className="form-label">Full Name *</label>
        <input className="form-input" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></div>
        <div className="form-group"><label className="form-label">Email *</label>
          <input className="form-input" type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></div></div>
      <div className="form-row"><div className="form-group"><label className="form-label">Phone</label>
        <input className="form-input" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></div>
        <div className="form-group"><label className="form-label">License No</label>
          <input className="form-input" value={form.licenseNo} onChange={e=>setForm({...form,licenseNo:e.target.value})}/></div></div>
      <div className="form-row"><div className="form-group"><label className="form-label">Specialization *</label>
        <input className="form-input" value={form.specialization} onChange={e=>setForm({...form,specialization:e.target.value})} placeholder="e.g. Cardiology"/></div>
        <div className="form-group"><label className="form-label">Department *</label>
          <input className="form-input" value={form.department} onChange={e=>setForm({...form,department:e.target.value})} placeholder="e.g. Cardiology"/></div></div>
      <div className="form-row"><div className="form-group"><label className="form-label">Experience (years)</label>
        <input className="form-input" type="number" value={form.experience} onChange={e=>setForm({...form,experience:e.target.value})}/></div>
        <div className="form-group"><label className="form-label">Consultation Fee (₹)</label>
          <input className="form-input" type="number" value={form.consultationFee} onChange={e=>setForm({...form,consultationFee:e.target.value})}/></div></div>
    </Modal>
  </>;
}

/* ═══════════════════════════════════════════════════════════════════════════
   APPOINTMENTS VIEW
   ═══════════════════════════════════════════════════════════════════════════ */
function AppointmentsView({toast}){
  const[apts,setApts]=useState([]);const[loading,setLoading]=useState(true);const[modalOpen,setModalOpen]=useState(false);
  const[patients,setPatients]=useState([]);const[doctors,setDoctors]=useState([]);
  const[form,setForm]=useState({patientId:"",doctorId:"",date:"",timeSlot:"09:00",type:"opd",reason:""});

  const load=useCallback(async()=>{setLoading(true);try{
    const[a,p,d]=await Promise.all([api.get("/appointments"),api.get("/patients"),api.get("/doctors")]);
    setApts(a.data.appointments||[]);setPatients(p.data.patients||[]);setDoctors(d.data.doctors||[]);
  }catch{}finally{setLoading(false)}},[]);
  useEffect(()=>{load()},[load]);

  const handleSubmit=async()=>{try{await api.post("/appointments",form);toast("Appointment booked!");setModalOpen(false);load();
  }catch(e){toast(e.response?.data?.message||"Error","error")}};

  const updateStatus=async(id,status)=>{try{await api.put(`/appointments/${id}`,{status});toast(`Appointment ${status}`);load()
  }catch(e){toast(e.response?.data?.message||"Error","error")}};

  return<>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
      <div><div style={{fontSize:22,fontWeight:700}}>📅 Appointments</div>
        <div style={{fontSize:12,color:P.textMuted,marginTop:2}}>{apts.length} total appointments</div></div>
      <button className="btn btn-primary" onClick={()=>setModalOpen(true)}>+ Book Appointment</button></div>

    <div className="panel"><div className="panel-header"><div className="panel-title">All Appointments</div></div>
      <table className="data-table"><thead><tr><th>ID</th><th>Patient</th><th>Doctor</th><th>Date</th><th>Time</th><th>Type</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody className="cascade">{loading?<tr><td colSpan="8" style={{textAlign:"center",color:P.textMuted}}>Loading...</td></tr>:
          apts.map(a=><tr key={a._id}>
            <td><span style={{fontFamily:"'JetBrains Mono'",fontSize:12,color:P.accent}}>{a.appointmentId}</span></td>
            <td style={{fontWeight:600}}>{a.patientId?.name||"N/A"}</td>
            <td>{a.doctorId?.userId?.name||"N/A"}</td>
            <td style={{fontSize:12}}>{a.date?new Date(a.date).toLocaleDateString("en-IN"):"-"}</td>
            <td style={{fontFamily:"'JetBrains Mono'",fontSize:12}}>{a.timeSlot}</td>
            <td><span className="badge badge-cyan">{a.type}</span></td>
            <td><StatusBadge s={a.status}/></td>
            <td><div style={{display:"flex",gap:4}}>
              {a.status==="pending"&&<button className="btn btn-success" style={{padding:"3px 8px",fontSize:10}} onClick={()=>updateStatus(a._id,"confirmed")}>Confirm</button>}
              {["pending","confirmed"].includes(a.status)&&<button className="btn btn-danger" style={{padding:"3px 8px",fontSize:10}} onClick={()=>updateStatus(a._id,"cancelled")}>Cancel</button>}
              {a.status==="confirmed"&&<button className="btn btn-primary" style={{padding:"3px 8px",fontSize:10}} onClick={()=>updateStatus(a._id,"completed")}>Complete</button>}
            </div></td>
          </tr>)}</tbody></table></div>

    <Modal open={modalOpen} onClose={()=>setModalOpen(false)} title="Book Appointment"
      footer={<><button className="btn btn-ghost" onClick={()=>setModalOpen(false)}>Cancel</button>
        <button className="btn btn-primary" onClick={handleSubmit}>Book</button></>}>
      <div className="form-row"><div className="form-group"><label className="form-label">Patient *</label>
        <select className="form-select" value={form.patientId} onChange={e=>setForm({...form,patientId:e.target.value})}>
          <option value="">Select Patient</option>{patients.map(p=><option key={p._id} value={p._id}>{p.name} ({p.patientId})</option>)}</select></div>
        <div className="form-group"><label className="form-label">Doctor *</label>
          <select className="form-select" value={form.doctorId} onChange={e=>setForm({...form,doctorId:e.target.value})}>
            <option value="">Select Doctor</option>{doctors.map(d=><option key={d._id} value={d._id}>{d.userId?.name} — {d.specialization}</option>)}</select></div></div>
      <div className="form-row"><div className="form-group"><label className="form-label">Date *</label>
        <input className="form-input" type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/></div>
        <div className="form-group"><label className="form-label">Time Slot *</label>
          <select className="form-select" value={form.timeSlot} onChange={e=>setForm({...form,timeSlot:e.target.value})}>
            {["09:00","09:15","09:30","09:45","10:00","10:30","11:00","11:30","14:00","14:30","15:00","15:30","16:00"].map(t=><option key={t} value={t}>{t}</option>)}</select></div></div>
      <div className="form-row"><div className="form-group"><label className="form-label">Type</label>
        <select className="form-select" value={form.type} onChange={e=>setForm({...form,type:e.target.value})}>
          <option value="opd">OPD</option><option value="ipd">IPD</option><option value="emergency">Emergency</option><option value="telemedicine">Telemedicine</option></select></div>
        <div className="form-group"><label className="form-label">Reason</label>
          <input className="form-input" value={form.reason} onChange={e=>setForm({...form,reason:e.target.value})} placeholder="e.g. Follow-up"/></div></div>
    </Modal>
  </>;
}

/* ═══════════════════════════════════════════════════════════════════════════
   OPD VIEW
   ═══════════════════════════════════════════════════════════════════════════ */
function OPDView({toast}){
  const[visits,setVisits]=useState([]);const[loading,setLoading]=useState(true);const[modalOpen,setModalOpen]=useState(false);
  const[patients,setPatients]=useState([]);const[doctors,setDoctors]=useState([]);
  const[form,setForm]=useState({patientId:"",doctorId:"",chiefComplaint:"",vitals:{bp:"",pulse:"",temp:"",weight:"",spo2:""},diagnosis:"",clinicalNotes:""});

  const load=useCallback(async()=>{setLoading(true);try{
    const[v,p,d]=await Promise.all([api.get("/opd"),api.get("/patients"),api.get("/doctors")]);
    setVisits(v.data.visits||[]);setPatients(p.data.patients||[]);setDoctors(d.data.doctors||[]);
  }catch{}finally{setLoading(false)}},[]);
  useEffect(()=>{load()},[load]);

  const handleSubmit=async()=>{try{await api.post("/opd",{...form,diagnosis:form.diagnosis?form.diagnosis.split(",").map(s=>s.trim()):[]});
    toast("OPD visit created");setModalOpen(false);load()}catch(e){toast(e.response?.data?.message||"Error","error")}};

  return<>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
      <div><div style={{fontSize:22,fontWeight:700}}>🏥 OPD Management</div>
        <div style={{fontSize:12,color:P.textMuted,marginTop:2}}>{visits.length} visits recorded</div></div>
      <button className="btn btn-primary" onClick={()=>setModalOpen(true)}>+ New OPD Visit</button></div>

    <div className="panel"><div className="panel-header"><div className="panel-title">OPD Visits</div></div>
      <table className="data-table"><thead><tr><th>Patient</th><th>Doctor</th><th>Chief Complaint</th><th>Diagnosis</th><th>Date</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody className="cascade">{loading?<tr><td colSpan="7" style={{textAlign:"center",color:P.textMuted}}>Loading...</td></tr>:
          visits.map(v=><tr key={v._id}>
            <td style={{fontWeight:600}}>{v.patientId?.name||"N/A"}</td>
            <td>{v.doctorId?.userId?.name||"N/A"}</td>
            <td style={{maxWidth:200,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{v.chiefComplaint||"-"}</td>
            <td>{(v.diagnosis||[]).map((d,i)=><span key={i} className="badge badge-blue" style={{marginRight:4}}>{d}</span>)}</td>
            <td style={{fontSize:12}}>{v.visitDate?new Date(v.visitDate).toLocaleDateString("en-IN"):"-"}</td>
            <td><StatusBadge s={v.status}/></td>
            <td>{v.status==="open"&&<button className="btn btn-success" style={{padding:"3px 8px",fontSize:10}} onClick={async()=>{
              try{await api.put(`/opd/${v._id}`,{status:"completed"});toast("Visit completed");load()}catch(e){toast("Error","error")}}}>Complete</button>}</td>
          </tr>)}</tbody></table></div>

    <Modal open={modalOpen} onClose={()=>setModalOpen(false)} title="New OPD Visit" wide
      footer={<><button className="btn btn-ghost" onClick={()=>setModalOpen(false)}>Cancel</button>
        <button className="btn btn-primary" onClick={handleSubmit}>Create Visit</button></>}>
      <div className="form-row"><div className="form-group"><label className="form-label">Patient *</label>
        <select className="form-select" value={form.patientId} onChange={e=>setForm({...form,patientId:e.target.value})}>
          <option value="">Select</option>{patients.map(p=><option key={p._id} value={p._id}>{p.name}</option>)}</select></div>
        <div className="form-group"><label className="form-label">Doctor *</label>
          <select className="form-select" value={form.doctorId} onChange={e=>setForm({...form,doctorId:e.target.value})}>
            <option value="">Select</option>{doctors.map(d=><option key={d._id} value={d._id}>{d.userId?.name} — {d.specialization}</option>)}</select></div></div>
      <div className="form-group"><label className="form-label">Chief Complaint</label>
        <textarea className="form-textarea" value={form.chiefComplaint} onChange={e=>setForm({...form,chiefComplaint:e.target.value})}/></div>
      <div style={{fontSize:13,fontWeight:600,marginBottom:8,color:P.textMuted}}>Vitals</div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:10,marginBottom:16}}>
        {[["BP","bp","120/80"],["Pulse","pulse","72"],["Temp","temp","98.6"],["Weight","weight","70"],["SpO₂","spo2","98"]].map(([l,k,ph])=>
          <div key={k} className="form-group" style={{marginBottom:0}}><label className="form-label">{l}</label>
            <input className="form-input" placeholder={ph} value={form.vitals[k]} onChange={e=>setForm({...form,vitals:{...form.vitals,[k]:e.target.value}})}/></div>)}</div>
      <div className="form-row"><div className="form-group"><label className="form-label">Diagnosis (comma-separated)</label>
        <input className="form-input" value={form.diagnosis} onChange={e=>setForm({...form,diagnosis:e.target.value})}/></div>
        <div className="form-group"><label className="form-label">Clinical Notes</label>
          <input className="form-input" value={form.clinicalNotes} onChange={e=>setForm({...form,clinicalNotes:e.target.value})}/></div></div>
    </Modal>
  </>;
}

/* ═══════════════════════════════════════════════════════════════════════════
   IPD VIEW
   ═══════════════════════════════════════════════════════════════════════════ */
function IPDView({toast}){
  const[beds,setBeds]=useState([]);const[admissions,setAdmissions]=useState([]);const[wards,setWards]=useState([]);
  const[loading,setLoading]=useState(true);const[modalOpen,setModalOpen]=useState(false);const[selected,setSelected]=useState(null);
  const[patients,setPatients]=useState([]);const[doctors,setDoctors]=useState([]);
  const[form,setForm]=useState({patientId:"",doctorId:"",wardId:"",bedId:"",admissionReason:""});

  const load=useCallback(async()=>{setLoading(true);try{
    const[b,a,w,p,d]=await Promise.all([api.get("/ipd/beds"),api.get("/ipd/admissions?status=admitted"),api.get("/ipd/wards"),api.get("/patients"),api.get("/doctors")]);
    setBeds(b.data.beds||[]);setAdmissions(a.data.admissions||[]);setWards(w.data.wards||[]);setPatients(p.data.patients||[]);setDoctors(d.data.doctors||[]);
  }catch{}finally{setLoading(false)}},[]);
  useEffect(()=>{load()},[load]);

  const handleSubmit=async()=>{try{await api.post("/ipd/admissions",form);toast("Patient admitted!");setModalOpen(false);load();
  }catch(e){toast(e.response?.data?.message||"Error","error")}};

  const discharge=async(id)=>{try{await api.put(`/ipd/admissions/${id}`,{status:"discharged"});toast("Patient discharged");load();setSelected(null);
  }catch(e){toast(e.response?.data?.message||"Error","error")}};

  const avail=beds.filter(b=>b.status==="available").length;const occ=beds.filter(b=>b.status==="occupied").length;const maint=beds.filter(b=>b.status==="maintenance").length;

  return<>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
      <div><div style={{fontSize:22,fontWeight:700}}>🛏️ IPD & Bed Management</div>
        <div style={{fontSize:12,color:P.textMuted,marginTop:2}}>{wards.length} wards · {beds.length} beds</div></div>
      <button className="btn btn-primary" onClick={()=>setModalOpen(true)}>+ Admit Patient</button></div>

    <div style={{display:"flex",gap:10,marginBottom:20}}>
      {[["🟢","Available",avail,P.emerald],["🔴","Occupied",occ,P.rose],["🟡","Maintenance",maint,P.amber]].map(([ic,l,n,c])=>
        <div key={l} style={{padding:"10px 20px",background:`${c}10`,border:`1px solid ${c}30`,borderRadius:10,display:"flex",alignItems:"center",gap:8}}>
          <span>{ic}</span><div><div style={{fontSize:18,fontWeight:700,color:c}}>{n}</div><div style={{fontSize:11,color:P.textMuted}}>{l}</div></div></div>)}</div>

    <div className="grid-2">
      <div className="panel"><div className="panel-header"><div className="panel-title">🗺️ Bed Map</div></div>
        <div className="panel-body">{loading?<div style={{color:P.textMuted}}>Loading...</div>:
          <div className="bed-grid">{beds.map(b=><div key={b._id} className={`bed-cell bed-${b.status}`}
            onClick={()=>setSelected(b)} title={`${b.bedNumber} — ${b.status}`}>
            <span style={{fontSize:14}}>🛏</span><span>{b.bedNumber}</span></div>)}</div>}</div></div>

      <div className="panel"><div className="panel-header"><div className="panel-title">📋 {selected?"Bed "+selected.bedNumber:"Select a Bed"}</div></div>
        <div className="panel-body">{selected?<div>
          <StatusBadge s={selected.status}/>
          {selected.status==="occupied"&&selected.currentPatientId&&<div style={{marginTop:14}}>
            <div style={{fontSize:13,color:P.textMuted}}>Current Patient</div>
            <div style={{fontWeight:600,marginTop:4}}>{selected.currentPatientId.name||"Patient"}</div>
            <button className="btn btn-danger" style={{marginTop:12,width:"100%",justifyContent:"center"}}
              onClick={()=>{const adm=admissions.find(a=>a.bedId?._id===selected._id||a.bedId===selected._id);if(adm)discharge(adm._id)}}>Discharge</button></div>}
          {selected.status==="available"&&<div style={{marginTop:14}}><div style={{fontSize:13,color:P.textMuted,marginBottom:12}}>Ready for admission</div>
            <button className="btn btn-primary" style={{width:"100%",justifyContent:"center"}} onClick={()=>{setForm(f=>({...f,bedId:selected._id,wardId:selected.wardId?._id||""}));setModalOpen(true)}}>Admit Here</button></div>}
        </div>:<div style={{textAlign:"center",padding:"40px 0",color:P.textMuted}}><div style={{fontSize:32,marginBottom:8}}>🛏️</div>Click a bed</div>}</div></div></div>

    <Modal open={modalOpen} onClose={()=>setModalOpen(false)} title="Admit Patient"
      footer={<><button className="btn btn-ghost" onClick={()=>setModalOpen(false)}>Cancel</button>
        <button className="btn btn-primary" onClick={handleSubmit}>Admit</button></>}>
      <div className="form-row"><div className="form-group"><label className="form-label">Patient *</label>
        <select className="form-select" value={form.patientId} onChange={e=>setForm({...form,patientId:e.target.value})}>
          <option value="">Select</option>{patients.map(p=><option key={p._id} value={p._id}>{p.name}</option>)}</select></div>
        <div className="form-group"><label className="form-label">Doctor *</label>
          <select className="form-select" value={form.doctorId} onChange={e=>setForm({...form,doctorId:e.target.value})}>
            <option value="">Select</option>{doctors.map(d=><option key={d._id} value={d._id}>{d.userId?.name}</option>)}</select></div></div>
      <div className="form-row"><div className="form-group"><label className="form-label">Ward</label>
        <select className="form-select" value={form.wardId} onChange={e=>setForm({...form,wardId:e.target.value})}>
          <option value="">Select</option>{wards.map(w=><option key={w._id} value={w._id}>{w.name} ({w.type})</option>)}</select></div>
        <div className="form-group"><label className="form-label">Bed</label>
          <select className="form-select" value={form.bedId} onChange={e=>setForm({...form,bedId:e.target.value})}>
            <option value="">Select</option>{beds.filter(b=>b.status==="available"&&(!form.wardId||b.wardId?._id===form.wardId)).map(b=>
              <option key={b._id} value={b._id}>{b.bedNumber}</option>)}</select></div></div>
      <div className="form-group"><label className="form-label">Admission Reason</label>
        <textarea className="form-textarea" value={form.admissionReason} onChange={e=>setForm({...form,admissionReason:e.target.value})}/></div>
    </Modal>
  </>;
}

/* ═══════════════════════════════════════════════════════════════════════════
   LABORATORY VIEW
   ═══════════════════════════════════════════════════════════════════════════ */
function LabView({toast}){
  const[orders,setOrders]=useState([]);const[loading,setLoading]=useState(true);const[modalOpen,setModalOpen]=useState(false);
  const[patients,setPatients]=useState([]);const[doctors,setDoctors]=useState([]);const[filter,setFilter]=useState("");
  const[form,setForm]=useState({patientId:"",doctorId:"",tests:[{testName:"",testCode:"",urgency:"routine",price:""}]});

  const load=useCallback(async()=>{setLoading(true);try{
    const[o,p,d]=await Promise.all([api.get(`/lab/orders${filter?`?status=${filter}`:""}`),api.get("/patients"),api.get("/doctors")]);
    setOrders(o.data.orders||[]);setPatients(p.data.patients||[]);setDoctors(d.data.doctors||[]);
  }catch{}finally{setLoading(false)}},[filter]);
  useEffect(()=>{load()},[load]);

  const handleSubmit=async()=>{try{await api.post("/lab/orders",{...form,tests:form.tests.filter(t=>t.testName)});
    toast("Lab order created");setModalOpen(false);load()}catch(e){toast(e.response?.data?.message||"Error","error")}};

  const updateStatus=async(id,status)=>{try{await api.put(`/lab/orders/${id}`,{status});toast(`Status: ${status}`);load();
  }catch(e){toast("Error","error")}};

  const statusCounts=useMemo(()=>{const c={ordered:0,sample_collected:0,processing:0,completed:0};
    orders.forEach(o=>c[o.status]=(c[o.status]||0)+1);return c},[orders]);

  return<>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
      <div><div style={{fontSize:22,fontWeight:700}}>🧪 Laboratory</div>
        <div style={{fontSize:12,color:P.textMuted,marginTop:2}}>{orders.length} lab orders</div></div>
      <button className="btn btn-primary" onClick={()=>setModalOpen(true)}>+ New Lab Order</button></div>

    <div className="pipeline">
      {[["","All",orders.length],["ordered","Ordered",statusCounts.ordered],["sample_collected","Collected",statusCounts.sample_collected],
        ["processing","Processing",statusCounts.processing],["completed","Completed",statusCounts.completed]].map(([v,l,c])=>
        <div key={v} className={`pipeline-step ${filter===v?"active":""}`} onClick={()=>setFilter(v)}>
          <span className="pipeline-count">{c}</span>{l}</div>)}</div>

    <div className="panel"><table className="data-table"><thead><tr><th>Test ID</th><th>Patient</th><th>Doctor</th><th>Tests</th><th>Urgency</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody className="cascade">{loading?<tr><td colSpan="7" style={{textAlign:"center",color:P.textMuted}}>Loading...</td></tr>:
        orders.map(o=><tr key={o._id}>
          <td><span style={{fontFamily:"'JetBrains Mono'",fontSize:12,color:P.accent}}>{o.testId}</span></td>
          <td style={{fontWeight:600}}>{o.patientId?.name||"N/A"}</td>
          <td>{o.doctorId?.userId?.name||"N/A"}</td>
          <td>{(o.tests||[]).map((t,i)=><span key={i} className="badge badge-cyan" style={{marginRight:4}}>{t.testName}</span>)}</td>
          <td>{o.tests?.[0]?.urgency&&<StatusBadge s={o.tests[0].urgency}/>}</td>
          <td><StatusBadge s={o.status}/></td>
          <td><div style={{display:"flex",gap:4}}>
            {o.status==="ordered"&&<button className="btn btn-ghost" style={{padding:"3px 8px",fontSize:10}} onClick={()=>updateStatus(o._id,"sample_collected")}>Collect</button>}
            {o.status==="sample_collected"&&<button className="btn btn-ghost" style={{padding:"3px 8px",fontSize:10}} onClick={()=>updateStatus(o._id,"processing")}>Process</button>}
            {o.status==="processing"&&<button className="btn btn-success" style={{padding:"3px 8px",fontSize:10}} onClick={()=>updateStatus(o._id,"completed")}>Complete</button>}
          </div></td></tr>)}</tbody></table></div>

    <Modal open={modalOpen} onClose={()=>setModalOpen(false)} title="New Lab Order"
      footer={<><button className="btn btn-ghost" onClick={()=>setModalOpen(false)}>Cancel</button>
        <button className="btn btn-primary" onClick={handleSubmit}>Create Order</button></>}>
      <div className="form-row"><div className="form-group"><label className="form-label">Patient *</label>
        <select className="form-select" value={form.patientId} onChange={e=>setForm({...form,patientId:e.target.value})}>
          <option value="">Select</option>{patients.map(p=><option key={p._id} value={p._id}>{p.name}</option>)}</select></div>
        <div className="form-group"><label className="form-label">Ordering Doctor *</label>
          <select className="form-select" value={form.doctorId} onChange={e=>setForm({...form,doctorId:e.target.value})}>
            <option value="">Select</option>{doctors.map(d=><option key={d._id} value={d._id}>{d.userId?.name}</option>)}</select></div></div>
      <div style={{fontSize:13,fontWeight:600,marginBottom:8,color:P.textMuted}}>Tests</div>
      {form.tests.map((t,i)=><div key={i} style={{display:"grid",gridTemplateColumns:"2fr 1fr 1fr 1fr auto",gap:8,marginBottom:8}}>
        <input className="form-input" placeholder="Test Name" value={t.testName} onChange={e=>{const ts=[...form.tests];ts[i]={...ts[i],testName:e.target.value};setForm({...form,tests:ts})}}/>
        <input className="form-input" placeholder="Code" value={t.testCode} onChange={e=>{const ts=[...form.tests];ts[i]={...ts[i],testCode:e.target.value};setForm({...form,tests:ts})}}/>
        <select className="form-select" value={t.urgency} onChange={e=>{const ts=[...form.tests];ts[i]={...ts[i],urgency:e.target.value};setForm({...form,tests:ts})}}>
          <option value="routine">Routine</option><option value="urgent">Urgent</option><option value="stat">STAT</option></select>
        <input className="form-input" type="number" placeholder="₹" value={t.price} onChange={e=>{const ts=[...form.tests];ts[i]={...ts[i],price:Number(e.target.value)};setForm({...form,tests:ts})}}/>
        {form.tests.length>1&&<button className="btn btn-danger" style={{padding:"4px 8px"}} onClick={()=>{const ts=form.tests.filter((_,j)=>j!==i);setForm({...form,tests:ts})}}>✕</button>}
      </div>)}
      <button className="btn btn-ghost" style={{marginTop:4}} onClick={()=>setForm({...form,tests:[...form.tests,{testName:"",testCode:"",urgency:"routine",price:""}]})}>+ Add Test</button>
    </Modal>
  </>;
}

/* ═══════════════════════════════════════════════════════════════════════════
   PHARMACY VIEW
   ═══════════════════════════════════════════════════════════════════════════ */
function PharmacyView({toast}){
  const[medicines,setMedicines]=useState([]);const[loading,setLoading]=useState(true);const[modalOpen,setModalOpen]=useState(false);
  const[search,setSearch]=useState("");
  const[form,setForm]=useState({name:"",genericName:"",category:"",form:"tablet",strength:"",stock:"",minStockAlert:"10",unitPrice:"",brand:"",supplier:""});

  const load=useCallback(async()=>{setLoading(true);try{const r=await api.get(`/pharmacy/medicines?search=${search}`);setMedicines(r.data.medicines||[])}catch{}finally{setLoading(false)}},[search]);
  useEffect(()=>{load()},[load]);

  const handleSubmit=async()=>{try{await api.post("/pharmacy/medicines",form);toast("Medicine added");setModalOpen(false);load();
  }catch(e){toast(e.response?.data?.message||"Error","error")}};

  const lowStock=medicines.filter(m=>m.stock<=m.minStockAlert).length;

  return<>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
      <div><div style={{fontSize:22,fontWeight:700}}>💊 Pharmacy & Inventory</div>
        <div style={{fontSize:12,color:P.textMuted,marginTop:2}}>{medicines.length} medicines · {lowStock>0?<span style={{color:P.rose}}>{lowStock} low stock</span>:"All stocked"}</div></div>
      <button className="btn btn-primary" onClick={()=>setModalOpen(true)}>+ Add Medicine</button></div>

    <div style={{marginBottom:16}}><input className="form-input" placeholder="Search medicines..." value={search} onChange={e=>setSearch(e.target.value)} style={{maxWidth:400}}/></div>

    <div className="panel"><table className="data-table"><thead><tr><th>Name</th><th>Brand</th><th>Category</th><th>Form</th><th>Strength</th><th>Stock</th><th>Price</th><th>Status</th></tr></thead>
      <tbody className="cascade">{loading?<tr><td colSpan="8" style={{textAlign:"center",color:P.textMuted}}>Loading...</td></tr>:
        medicines.map(m=><tr key={m._id}>
          <td><div style={{fontWeight:600}}>{m.name}</div><div style={{fontSize:11,color:P.textMuted}}>{m.genericName}</div></td>
          <td style={{fontSize:12}}>{m.brand}</td>
          <td><span className="badge badge-blue">{m.category}</span></td>
          <td style={{fontSize:12}}>{m.form}</td>
          <td style={{fontSize:12}}>{m.strength}</td>
          <td><span style={{fontFamily:"'JetBrains Mono'",fontWeight:700,color:m.stock<=m.minStockAlert?P.rose:P.emerald}}>{m.stock}</span></td>
          <td style={{fontFamily:"'JetBrains Mono'",fontSize:12}}>₹{m.unitPrice}</td>
          <td>{m.stock<=m.minStockAlert?<span className="badge badge-rose">LOW STOCK</span>:<span className="badge badge-green">OK</span>}</td>
        </tr>)}</tbody></table></div>

    <Modal open={modalOpen} onClose={()=>setModalOpen(false)} title="Add Medicine"
      footer={<><button className="btn btn-ghost" onClick={()=>setModalOpen(false)}>Cancel</button>
        <button className="btn btn-primary" onClick={handleSubmit}>Add</button></>}>
      <div className="form-row"><div className="form-group"><label className="form-label">Medicine Name *</label>
        <input className="form-input" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></div>
        <div className="form-group"><label className="form-label">Generic Name</label>
          <input className="form-input" value={form.genericName} onChange={e=>setForm({...form,genericName:e.target.value})}/></div></div>
      <div className="form-row"><div className="form-group"><label className="form-label">Brand</label>
        <input className="form-input" value={form.brand} onChange={e=>setForm({...form,brand:e.target.value})}/></div>
        <div className="form-group"><label className="form-label">Category</label>
          <input className="form-input" value={form.category} onChange={e=>setForm({...form,category:e.target.value})} placeholder="e.g. antibiotic"/></div></div>
      <div className="form-row"><div className="form-group"><label className="form-label">Form</label>
        <select className="form-select" value={form.form} onChange={e=>setForm({...form,form:e.target.value})}>
          {["tablet","capsule","syrup","injection","cream","drops","inhaler"].map(f=><option key={f}>{f}</option>)}</select></div>
        <div className="form-group"><label className="form-label">Strength</label>
          <input className="form-input" value={form.strength} onChange={e=>setForm({...form,strength:e.target.value})} placeholder="e.g. 500mg"/></div></div>
      <div className="form-row"><div className="form-group"><label className="form-label">Initial Stock</label>
        <input className="form-input" type="number" value={form.stock} onChange={e=>setForm({...form,stock:e.target.value})}/></div>
        <div className="form-group"><label className="form-label">Unit Price (₹)</label>
          <input className="form-input" type="number" value={form.unitPrice} onChange={e=>setForm({...form,unitPrice:e.target.value})}/></div></div>
    </Modal>
  </>;
}

/* ═══════════════════════════════════════════════════════════════════════════
   BILLING VIEW
   ═══════════════════════════════════════════════════════════════════════════ */
function BillingView({toast}){
  const[bills,setBills]=useState([]);const[loading,setLoading]=useState(true);const[modalOpen,setModalOpen]=useState(false);const[payModal,setPayModal]=useState(null);
  const[patients,setPatients]=useState([]);
  const[form,setForm]=useState({patientId:"",referenceType:"opd",items:[{description:"",category:"consultation",quantity:1,unitPrice:""}],tax:"",discount:""});
  const[payForm,setPayForm]=useState({amount:"",method:"cash"});

  const load=useCallback(async()=>{setLoading(true);try{
    const[b,p]=await Promise.all([api.get("/billing/bills"),api.get("/patients")]);setBills(b.data.bills||[]);setPatients(p.data.patients||[]);
  }catch{}finally{setLoading(false)}},[]);
  useEffect(()=>{load()},[load]);

  const handleSubmit=async()=>{try{await api.post("/billing/bills",{...form,tax:Number(form.tax)||0,discount:Number(form.discount)||0,
    items:form.items.map(i=>({...i,unitPrice:Number(i.unitPrice)||0,quantity:Number(i.quantity)||1}))});
    toast("Bill generated");setModalOpen(false);load()}catch(e){toast(e.response?.data?.message||"Error","error")}};

  const handlePayment=async()=>{if(!payModal)return;try{await api.post("/billing/payments",{billId:payModal._id,amount:Number(payForm.amount),method:payForm.method});
    toast("Payment recorded");setPayModal(null);load()}catch(e){toast(e.response?.data?.message||"Error","error")}};

  const totalBilled=bills.reduce((s,b)=>s+b.totalAmount,0);const totalPaid=bills.reduce((s,b)=>s+b.paidAmount,0);

  return<>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
      <div><div style={{fontSize:22,fontWeight:700}}>🧾 Billing & Payments</div>
        <div style={{fontSize:12,color:P.textMuted,marginTop:2}}>{bills.length} bills</div></div>
      <button className="btn btn-primary" onClick={()=>setModalOpen(true)}>+ Generate Bill</button></div>

    <div className="stats-grid" style={{gridTemplateColumns:"repeat(3,1fr)"}}>
      {[{icon:"💰",color:"blue",label:"Total Billed",val:`₹${totalBilled.toLocaleString()}`},
        {icon:"✅",color:"emerald",label:"Collected",val:`₹${totalPaid.toLocaleString()}`},
        {icon:"⏳",color:"amber",label:"Pending",val:`₹${(totalBilled-totalPaid).toLocaleString()}`}].map((s,i)=>
        <div key={i} className={`stat-card ${s.color}`}><div className={`stat-icon ${s.color}`}>{s.icon}</div>
          <div className="stat-value">{s.val}</div><div className="stat-label">{s.label}</div></div>)}</div>

    <div className="panel"><table className="data-table"><thead><tr><th>Bill ID</th><th>Patient</th><th>Type</th><th>Total</th><th>Paid</th><th>Due</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody className="cascade">{loading?<tr><td colSpan="8" style={{textAlign:"center",color:P.textMuted}}>Loading...</td></tr>:
        bills.map(b=><tr key={b._id}>
          <td><span style={{fontFamily:"'JetBrains Mono'",fontSize:12,color:P.accent}}>{b.billId}</span></td>
          <td style={{fontWeight:600}}>{b.patientId?.name||"N/A"}</td>
          <td><span className="badge badge-cyan">{b.referenceType}</span></td>
          <td style={{fontFamily:"'JetBrains Mono'"}}>₹{b.totalAmount?.toLocaleString()}</td>
          <td style={{fontFamily:"'JetBrains Mono'",color:P.emerald}}>₹{b.paidAmount?.toLocaleString()}</td>
          <td style={{fontFamily:"'JetBrains Mono'",color:b.totalAmount-b.paidAmount>0?P.rose:P.emerald}}>₹{(b.totalAmount-b.paidAmount).toLocaleString()}</td>
          <td><StatusBadge s={b.status}/></td>
          <td>{b.status!=="paid"&&<button className="btn btn-primary" style={{padding:"3px 10px",fontSize:10}} onClick={()=>{setPayModal(b);setPayForm({amount:String(b.totalAmount-b.paidAmount),method:"cash"})}}>Pay</button>}</td>
        </tr>)}</tbody></table></div>

    <Modal open={modalOpen} onClose={()=>setModalOpen(false)} title="Generate Bill" wide
      footer={<><button className="btn btn-ghost" onClick={()=>setModalOpen(false)}>Cancel</button>
        <button className="btn btn-primary" onClick={handleSubmit}>Generate</button></>}>
      <div className="form-row"><div className="form-group"><label className="form-label">Patient *</label>
        <select className="form-select" value={form.patientId} onChange={e=>setForm({...form,patientId:e.target.value})}>
          <option value="">Select</option>{patients.map(p=><option key={p._id} value={p._id}>{p.name}</option>)}</select></div>
        <div className="form-group"><label className="form-label">Type</label>
          <select className="form-select" value={form.referenceType} onChange={e=>setForm({...form,referenceType:e.target.value})}>
            <option value="opd">OPD</option><option value="ipd">IPD</option><option value="emergency">Emergency</option></select></div></div>
      <div style={{fontSize:13,fontWeight:600,marginBottom:8,color:P.textMuted}}>Line Items</div>
      {form.items.map((item,i)=><div key={i} style={{display:"grid",gridTemplateColumns:"2fr 1fr 1fr 1fr auto",gap:8,marginBottom:8}}>
        <input className="form-input" placeholder="Description" value={item.description} onChange={e=>{const it=[...form.items];it[i]={...it[i],description:e.target.value};setForm({...form,items:it})}}/>
        <select className="form-select" value={item.category} onChange={e=>{const it=[...form.items];it[i]={...it[i],category:e.target.value};setForm({...form,items:it})}}>
          {["consultation","lab","medicine","room","procedure","nursing","misc"].map(c=><option key={c}>{c}</option>)}</select>
        <input className="form-input" type="number" placeholder="Qty" value={item.quantity} onChange={e=>{const it=[...form.items];it[i]={...it[i],quantity:Number(e.target.value)};setForm({...form,items:it})}}/>
        <input className="form-input" type="number" placeholder="₹ Price" value={item.unitPrice} onChange={e=>{const it=[...form.items];it[i]={...it[i],unitPrice:e.target.value};setForm({...form,items:it})}}/>
        {form.items.length>1&&<button className="btn btn-danger" style={{padding:"4px 8px"}} onClick={()=>setForm({...form,items:form.items.filter((_,j)=>j!==i)})}>✕</button>}
      </div>)}
      <button className="btn btn-ghost" style={{marginTop:4,marginBottom:12}} onClick={()=>setForm({...form,items:[...form.items,{description:"",category:"consultation",quantity:1,unitPrice:""}]})}>+ Add Item</button>
      <div className="form-row"><div className="form-group"><label className="form-label">Tax (₹)</label>
        <input className="form-input" type="number" value={form.tax} onChange={e=>setForm({...form,tax:e.target.value})}/></div>
        <div className="form-group"><label className="form-label">Discount (₹)</label>
          <input className="form-input" type="number" value={form.discount} onChange={e=>setForm({...form,discount:e.target.value})}/></div></div>
    </Modal>

    <Modal open={!!payModal} onClose={()=>setPayModal(null)} title={`Record Payment — ${payModal?.billId||""}`}
      footer={<><button className="btn btn-ghost" onClick={()=>setPayModal(null)}>Cancel</button>
        <button className="btn btn-primary" onClick={handlePayment}>Record Payment</button></>}>
      <div className="form-group"><label className="form-label">Amount (₹)</label>
        <input className="form-input" type="number" value={payForm.amount} onChange={e=>setPayForm({...payForm,amount:e.target.value})}/></div>
      <div className="form-group"><label className="form-label">Payment Method</label>
        <select className="form-select" value={payForm.method} onChange={e=>setPayForm({...payForm,method:e.target.value})}>
          {["cash","card","upi","insurance","online","cheque"].map(m=><option key={m}>{m}</option>)}</select></div>
    </Modal>
  </>;
}

/* ═══════════════════════════════════════════════════════════════════════════
   EMERGENCY VIEW
   ═══════════════════════════════════════════════════════════════════════════ */
function EmergencyView({toast}){
  const[cases,setCases]=useState([]);const[loading,setLoading]=useState(true);const[modalOpen,setModalOpen]=useState(false);
  const[doctors,setDoctors]=useState([]);
  const[form,setForm]=useState({patientName:"",phone:"",chiefComplaint:"",triageLevel:"3",triageColor:"yellow",arrivalMode:"walk-in",
    vitalsOnArrival:{bp:"",pulse:"",spo2:"",gcs:"",temp:""}});

  const load=useCallback(async()=>{setLoading(true);try{
    const[c,d]=await Promise.all([api.get("/emergency"),api.get("/doctors")]);setCases(c.data.cases||[]);setDoctors(d.data.doctors||[]);
  }catch{}finally{setLoading(false)}},[]);
  useEffect(()=>{load()},[load]);

  const handleSubmit=async()=>{try{await api.post("/emergency",form);toast("Emergency case registered");setModalOpen(false);load();
  }catch(e){toast(e.response?.data?.message||"Error","error")}};

  const updateStatus=async(id,status)=>{try{await api.put(`/emergency/${id}`,{status});toast(`Status: ${status}`);load();
  }catch(e){toast("Error","error")}};

  const assignDoctor=async(id,doctorId)=>{try{await api.put(`/emergency/${id}`,{assignedDoctor:doctorId});toast("Doctor assigned");load();
  }catch(e){toast("Error","error")}};

  const triageCols={red:P.rose,orange:P.amber,yellow:"#eab308",green:P.emerald,blue:P.cyan};

  return<>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
      <div><div style={{fontSize:22,fontWeight:700}}>🚨 Emergency Triage Board</div>
        <div style={{fontSize:12,color:P.textMuted,marginTop:2}}>{cases.length} active cases</div></div>
      <button className="btn btn-primary" onClick={()=>setModalOpen(true)}>+ New Emergency</button></div>

    <div style={{display:"flex",gap:10,marginBottom:20,flexWrap:"wrap"}}>
      {[["red","1","Critical"],["orange","2","Emergent"],["yellow","3","Urgent"],["green","4","Less Urgent"],["blue","5","Non-Urgent"]].map(([c,l,n])=>
        <div key={c} style={{display:"flex",alignItems:"center",gap:8,padding:"6px 14px",background:`${triageCols[c]}15`,border:`1px solid ${triageCols[c]}40`,borderRadius:8,fontSize:12,color:triageCols[c]}}>
          <span style={{fontWeight:700}}>L{l}</span><span>{n}</span></div>)}</div>

    <div style={{display:"flex",flexDirection:"column",gap:12}} className="cascade">
      {loading?<div style={{color:P.textMuted}}>Loading...</div>:cases.map(c=>{
        const tc=triageCols[c.triageColor]||P.amber;
        return<div key={c._id} className="panel" style={{borderLeft:`3px solid ${tc}`,borderRadius:14}}>
          <div style={{padding:"16px 20px",display:"flex",gap:16,alignItems:"center"}}>
            <div style={{width:52,height:52,borderRadius:12,flexShrink:0,background:`${tc}20`,border:`2px solid ${tc}60`,
              display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,fontWeight:900,color:tc,boxShadow:`0 0 16px ${tc}30`}}>
              L{c.triageLevel}</div>
            <div style={{flex:1}}>
              <div style={{display:"flex",alignItems:"center",gap:10}}>
                <span style={{fontWeight:700,fontSize:15}}>{c.patientName||c.patientId?.name||"Unknown"}</span>
                <span className="badge badge-gray">{c.caseId}</span><StatusBadge s={c.status}/>
              </div>
              <div style={{color:P.textMuted,fontSize:13,marginTop:4}}>{c.chiefComplaint}</div>
              {c.assignedDoctor&&<div style={{fontSize:12,color:P.accent,marginTop:4}}>👨‍⚕️ {c.assignedDoctor.userId?.name||"Assigned"}</div>}
            </div>
            <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
              {!c.assignedDoctor&&<select className="form-select" style={{padding:"4px 8px",fontSize:11,width:140}}
                onChange={e=>assignDoctor(c._id,e.target.value)} defaultValue="">
                <option value="" disabled>Assign Doctor</option>{doctors.map(d=><option key={d._id} value={d._id}>{d.userId?.name}</option>)}</select>}
              {c.status==="triaged"&&<button className="btn btn-primary" style={{fontSize:11,padding:"6px 12px"}} onClick={()=>updateStatus(c._id,"under_treatment")}>Start Treatment</button>}
              {c.status==="under_treatment"&&<button className="btn btn-success" style={{fontSize:11,padding:"6px 12px"}} onClick={()=>updateStatus(c._id,"stabilized")}>Stabilized</button>}
              {c.status==="stabilized"&&<button className="btn btn-ghost" style={{fontSize:11,padding:"6px 12px"}} onClick={()=>updateStatus(c._id,"discharged")}>Discharge</button>}
            </div>
          </div>
          {c.vitalsOnArrival&&<div style={{padding:"0 20px 16px"}}><div className="vitals-row">
            {[["HR",c.vitalsOnArrival.pulse,"BPM",P.rose],["SpO₂",c.vitalsOnArrival.spo2,"%",P.cyan],["BP",c.vitalsOnArrival.bp,"mmHg",P.amber],
              ["Temp",c.vitalsOnArrival.temp,"°F",P.violet],["GCS",c.vitalsOnArrival.gcs,"/15",P.emerald]].map(([l,v,u,col])=>
              v?<div key={l} className="vital-card"><div className="vital-val" style={{color:col}}>{v}</div>
                <div className="vital-unit">{u}</div><div className="vital-label">{l}</div></div>:null)}</div></div>}
        </div>})}</div>

    <Modal open={modalOpen} onClose={()=>setModalOpen(false)} title="New Emergency Case" wide
      footer={<><button className="btn btn-ghost" onClick={()=>setModalOpen(false)}>Cancel</button>
        <button className="btn btn-primary" onClick={handleSubmit}>Register</button></>}>
      <div className="form-row"><div className="form-group"><label className="form-label">Patient Name *</label>
        <input className="form-input" value={form.patientName} onChange={e=>setForm({...form,patientName:e.target.value})}/></div>
        <div className="form-group"><label className="form-label">Phone</label>
          <input className="form-input" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></div></div>
      <div className="form-group"><label className="form-label">Chief Complaint *</label>
        <textarea className="form-textarea" value={form.chiefComplaint} onChange={e=>setForm({...form,chiefComplaint:e.target.value})}/></div>
      <div className="form-row"><div className="form-group"><label className="form-label">Triage Level</label>
        <select className="form-select" value={form.triageLevel} onChange={e=>{
          const lvl=e.target.value;const colors={1:"red",2:"orange",3:"yellow",4:"green",5:"blue"};
          setForm({...form,triageLevel:lvl,triageColor:colors[lvl]})}}>
          <option value="1">1 — Critical</option><option value="2">2 — Emergent</option><option value="3">3 — Urgent</option>
          <option value="4">4 — Less Urgent</option><option value="5">5 — Non-Urgent</option></select></div>
        <div className="form-group"><label className="form-label">Arrival Mode</label>
          <select className="form-select" value={form.arrivalMode} onChange={e=>setForm({...form,arrivalMode:e.target.value})}>
            <option value="walk-in">Walk-in</option><option value="ambulance">Ambulance</option><option value="referred">Referred</option><option value="police">Police</option></select></div></div>
      <div style={{fontSize:13,fontWeight:600,marginBottom:8,color:P.textMuted}}>Vitals on Arrival</div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:10}}>
        {[["BP","bp","120/80"],["Pulse","pulse","72"],["SpO₂","spo2","98"],["GCS","gcs","15"],["Temp","temp","98.6"]].map(([l,k,ph])=>
          <div key={k} className="form-group" style={{marginBottom:0}}><label className="form-label">{l}</label>
            <input className="form-input" placeholder={ph} value={form.vitalsOnArrival[k]}
              onChange={e=>setForm({...form,vitalsOnArrival:{...form.vitalsOnArrival,[k]:e.target.value}})}/></div>)}</div>
    </Modal>
  </>;
}

/* ═══════════════════════════════════════════════════════════════════════════
   ANALYTICS VIEW
   ═══════════════════════════════════════════════════════════════════════════ */
function AnalyticsView(){
  const data=[{label:"Patients",val:85,color:P.accent},{label:"Revenue",val:72,color:P.emerald},
    {label:"OPD Load",val:68,color:P.amber},{label:"Bed Util.",val:78,color:P.rose},{label:"Lab",val:55,color:P.cyan},{label:"ER",val:42,color:P.violet}];
  return<>
    <div style={{fontSize:22,fontWeight:700,marginBottom:20}}>📊 Analytics Dashboard</div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:16,marginBottom:24}}>
      {data.map(d=><div key={d.label} className="panel" style={{padding:20,textAlign:"center"}}>
        <div style={{fontSize:14,fontWeight:600,marginBottom:12}}>{d.label}</div>
        <div style={{position:"relative",width:100,height:100,margin:"0 auto"}}>
          <svg width="100" height="100" viewBox="0 0 100 100" style={{transform:"rotate(-90deg)"}}>
            <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(56,130,246,0.1)" strokeWidth="10"/>
            <circle cx="50" cy="50" r="40" fill="none" stroke={d.color} strokeWidth="10"
              strokeDasharray={`${(d.val/100)*251.3} 251.3`} strokeLinecap="round" style={{transition:"stroke-dasharray 1s ease"}}/></svg>
          <div style={{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,fontWeight:700,color:d.color}}>{d.val}%</div>
        </div>
        <div style={{fontSize:12,color:P.textMuted,marginTop:8}}>Performance Index</div>
      </div>)}</div>
    <div className="panel"><div className="panel-header"><div className="panel-title">Monthly Trend</div></div>
      <div className="panel-body"><div className="bar-chart" style={{height:160}}>
        {["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"].map((m,i)=>{const v=40+Math.random()*50;
          return<div key={m} className="bar-col"><div style={{fontSize:10,color:P.textMuted}}>{Math.round(v)}</div>
            <div className="bar-fill" style={{height:`${v*1.4}px`}}/><div className="bar-label">{m}</div></div>})}</div></div></div>
  </>;
}

/* ═══════════════════════════════════════════════════════════════════════════
   SETTINGS VIEW
   ═══════════════════════════════════════════════════════════════════════════ */
function SettingsView({user}){
  return<>
    <div style={{fontSize:22,fontWeight:700,marginBottom:20}}>⚙️ Settings</div>
    <div className="grid-2">
      <div className="panel"><div className="panel-header"><div className="panel-title">👤 Profile</div></div>
        <div className="panel-body">
          <div style={{display:"flex",alignItems:"center",gap:16,marginBottom:20}}>
            <div className="avatar" style={{width:64,height:64,fontSize:24}}>{user.name?.charAt(0)}</div>
            <div><div style={{fontSize:18,fontWeight:700}}>{user.name}</div><div style={{color:P.textMuted,fontSize:13}}>{user.email}</div>
              <div style={{marginTop:4}}><span className="badge badge-violet">{user.role}</span></div></div></div>
          <div className="form-group"><label className="form-label">Name</label><input className="form-input" defaultValue={user.name}/></div>
          <div className="form-group"><label className="form-label">Email</label><input className="form-input" defaultValue={user.email}/></div>
          <button className="btn btn-primary">Update Profile</button>
        </div></div>
      <div className="panel"><div className="panel-header"><div className="panel-title">🔐 Security</div></div>
        <div className="panel-body">
          <div className="form-group"><label className="form-label">Current Password</label><input className="form-input" type="password"/></div>
          <div className="form-group"><label className="form-label">New Password</label><input className="form-input" type="password"/></div>
          <div className="form-group"><label className="form-label">Confirm Password</label><input className="form-input" type="password"/></div>
          <button className="btn btn-primary">Change Password</button>
        </div></div>
    </div>
    <div className="panel" style={{marginTop:16}}><div className="panel-header"><div className="panel-title">🏥 Hospital Info</div></div>
      <div className="panel-body">
        <div className="form-row"><div className="form-group"><label className="form-label">Hospital Name</label><input className="form-input" defaultValue="MediCore Hospital"/></div>
          <div className="form-group"><label className="form-label">Contact</label><input className="form-input" defaultValue="+91 22 2345 6789"/></div></div>
        <div className="form-group"><label className="form-label">Address</label><input className="form-input" defaultValue="123 Medical Drive, Mumbai, Maharashtra 400001"/></div>
        <button className="btn btn-primary">Save Settings</button>
      </div></div>
  </>;
}
