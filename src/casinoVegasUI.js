// (v1.7.26) Vegas Casino UI overhaul for Kiln & Crown:
// Neon marquee header, tactile chip-rack stake selector, live win-streak tracker,
// jackpot ticker, and landscape-safe responsive layout helpers.

export const VEGAS_CHIPS = [
  { value: 5, label: '£5', color: '#c63636', ring: '#f7d6d6' },
  { value: 25, label: '£25', color: '#24854a', ring: '#d1f7de' },
  { value: 50, label: '£50', color: '#2b6cb0', ring: '#d4e8ff' },
  { value: 100, label: '£100', color: '#22262f', ring: '#f5c451' },
  { value: 250, label: '£250', color: '#7b2cbf', ring: '#f0d9ff' },
  { value: 500, label: '£500', color: '#c87d1a', ring: '#fff0c4' },
];

export class VegasCasinoUI {
  constructor() {
    this.streak = 0;
    this.bestStreak = 0;
    this.sessionNet = 0;
    this.jackpot = 25000;
    this.lastBanner = null;
  }

  recordOutcome(stake, payout) {
    const net = (payout || 0) - (stake || 0);
    this.sessionNet = Math.round((this.sessionNet + net) * 100) / 100;
    this.jackpot = Math.round(this.jackpot + Math.max(1, (stake || 5) * 0.08));
    if (net > 0) {
      this.streak += 1;
      if (this.streak > this.bestStreak) this.bestStreak = this.streak;
    } else if (net < 0) {
      this.streak = 0;
    }
    return {
      net,
      streak: this.streak,
      hot: this.streak >= 3,
      jackpot: this.jackpot,
    };
  }

  renderHeader(parent, gameTitle, tagLine, credits) {
    if (!parent || typeof document === 'undefined') return null;
    const wrap = document.createElement('div');
    wrap.className = 'vegasHeader';
    const netSign = this.sessionNet > 0 ? '+' : this.sessionNet < 0 ? '−' : '';
    const netCls = this.sessionNet > 0 ? 'pos' : this.sessionNet < 0 ? 'neg' : '';
    wrap.innerHTML = `
      <div class="vegasBrand">
        <span class="vegasBadge">KILN &amp; CROWN · VEGAS FLOOR</span>
        <strong>${String(gameTitle || 'Casino').replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]))}</strong>
        <small>${String(tagLine || '').replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]))}</small>
      </div>
      <div class="vegasStats">
        <span class="vegasStat"><i>JACKPOT</i><b>£${this.jackpot.toLocaleString('en-GB')}</b></span>
        <span class="vegasStat ${this.streak >= 3 ? 'hot' : ''}"><i>STREAK</i><b>${this.streak}${this.streak >= 3 ? ' 🔥' : ''}</b></span>
        <span class="vegasStat ${netCls}"><i>SESSION</i><b>${netSign}£${Math.abs(this.sessionNet).toLocaleString('en-GB')}</b></span>
        <span class="vegasStat purse"><i>CREDITS</i><b>${Math.round(credits || 0).toLocaleString('en-GB')}</b></span>
      </div>`;
    parent.appendChild(wrap);
    return wrap;
  }

  renderChipRack(parent, currentStake, maxCredits, disabled, onSelect) {
    if (!parent || typeof document === 'undefined') return null;
    const rack = document.createElement('div');
    rack.className = 'vegasChipRack';
    for (const chip of VEGAS_CHIPS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vegasChip' + (currentStake === chip.value ? ' active' : '');
      btn.style.setProperty('--chip-bg', chip.color);
      btn.style.setProperty('--chip-ring', chip.ring);
      btn.textContent = chip.label;
      btn.disabled = !!disabled || chip.value > Math.max(5, maxCredits || 0);
      btn.setAttribute('aria-pressed', String(currentStake === chip.value));
      btn.onclick = () => onSelect?.(chip.value);
      rack.appendChild(btn);
    }
    parent.appendChild(rack);
    return rack;
  }
}

export const vegasUI = new VegasCasinoUI();
