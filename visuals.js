/**
 * visuals.js - Diagrama de Fases SVG Rediseñado
 */

document.addEventListener('DOMContentLoaded', () => {

    const phaseDiagramEl = document.getElementById('phase-diagram');

    // Unidad activa (recibida del evento)
    let currentUnit = { label: 'g/cm³', labelW: 'g', labelV: 'cm³' };

    // Colores para Dark Mode
    const colors = {
        solid: '#d97706', // naranja dorado oscuro
        water: '#0284c7', // azul agua vibrante
        air: '#94a3b8', // gris claro
        extra: '#8b5cf6', // violeta brillante
        text: '#e2e8f0', // blanco off
        line: '#64748b'  // gris slate
    };

    // ====================================================================
    // DIAGRAMA DE FASES SVG — 4 fases independientes
    // ====================================================================
    function updatePhaseDiagram(vars, soilType) {
        if (!phaseDiagramEl) return;
        const container = phaseDiagramEl;
        container.innerHTML = '';

        const hasExtraLayer = (soilType === 'extra_layer') &&
            ((vars.Vc !== null && vars.Vc > 0) || (vars.Wc !== null && vars.Wc > 0));

        const svgW = 600;
        const svgH = hasExtraLayer ? 400 : 340;
        const rectW = 220;
        const rectX = (svgW - rectW) / 2;

        // Zona del suelo: 3 fases internas
        const soilTop = hasExtraLayer ? 90 : 30;
        const soilH = 300; // altura fija

        // Zona de la capa extra (sobre el diagrama del suelo si aplica)
        const extraH = hasExtraLayer ? 60 : 0;
        const extraTop = hasExtraLayer ? 30 : 0;

        const Vs = vars.Vs !== null ? Math.max(0, vars.Vs) : null;
        const Vw = vars.Vw !== null ? Math.max(0, vars.Vw) : null;
        const Va = vars.Va !== null ? Math.max(0, vars.Va) : null;
        const Vc = vars.Vc !== null ? Math.max(0, vars.Vc) : 0;

        const hasData = Vs !== null || Vw !== null || Va !== null;
        let fracS, fracW, fracA;
        if (hasData) {
            const total = (Vs || 0) + (Vw || 0) + (Va || 0);
            fracS = total > 0 ? (Vs || 0) / total : 1 / 3;
            fracW = total > 0 ? (Vw || 0) / total : 1 / 3;
            fracA = total > 0 ? (Va || 0) / total : 1 / 3;
        } else {
            fracS = 0.40; fracW = 0.30; fracA = 0.30;
        }

        const hS = Math.round(fracS * soilH);
        const hW = Math.round(fracW * soilH);
        const hA = soilH - hS - hW;

        const yAir = soilTop;
        const yWater = soilTop + hA;
        const ySolids = soilTop + hA + hW;

        const fmt = (v, d = 2) => (v !== null && v !== undefined) ? v.toFixed(d) : '?';
        const u = currentUnit;

        // ---- Construir SVG ----
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('width', '100%');
        svg.setAttribute('viewBox', `0 0 ${svgW} ${svgH}`);
        svg.style.fontFamily = "'Roboto', sans-serif";
        svg.style.fontSize = '12px';
        svg.style.overflow = 'visible';

        const S = (tag, attrs, text) => {
            const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
            Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
            if (text !== undefined) el.textContent = text;
            return el;
        };

        // A) CAPA EXTRA
        if (hasExtraLayer) {
            svg.appendChild(S('rect', {
                x: rectX, y: extraTop, width: rectW, height: extraH,
                fill: 'rgba(139, 92, 246, 0.1)', stroke: colors.extra, 'stroke-width': 2,
                rx: 4
            }));
            const eyC = extraTop + extraH / 2;
            svg.appendChild(S('text', {
                x: rectX + rectW / 2, y: eyC - 6,
                'text-anchor': 'middle', fill: colors.extra,
                'font-size': '14', 'font-style': 'italic', 'font-weight': '600',
                'font-family': "'Poppins', sans-serif"
            }, 'CAPA EXTRA'));
            svg.appendChild(S('text', {
                x: rectX + rectW / 2, y: eyC + 10,
                'text-anchor': 'middle', fill: '#c4b5fd', 'font-size': '12'
            }, `V: ${fmt(Vc)} ${u.labelV}  |  W: ${fmt(vars.Wc)} ${u.labelW}`));
        }

        // B) Las 3 FASES DEL SUELO

        // AIRE
        svg.appendChild(S('rect', {
            x: rectX, y: yAir, width: rectW, height: hA,
            fill: 'transparent', stroke: colors.air, 'stroke-width': 1.5
        }));
        if (hA > 20) {
            const ay = yAir + hA / 2;
            svg.appendChild(S('text', {
                x: rectX + rectW / 2, y: ay - 6,
                'text-anchor': 'middle', fill: colors.air, 'font-size': '14', 'font-style': 'italic', 'font-weight': '600'
            }, 'AIRE'));
            svg.appendChild(S('text', {
                x: rectX + rectW / 2, y: ay + 10,
                'text-anchor': 'middle', fill: colors.text, 'font-size': '12'
            }, `V: ${fmt(vars.Va)} ${u.labelV}  |  W: 0 ${u.labelW}`));
        }

        // AGUA
        svg.appendChild(S('rect', {
            x: rectX, y: yWater, width: rectW, height: hW,
            fill: 'rgba(2, 132, 199, 0.15)', stroke: colors.water, 'stroke-width': 1.5
        }));
        if (hW > 20) {
            const wy = yWater + hW / 2;
            svg.appendChild(S('text', {
                x: rectX + rectW / 2, y: wy - 6,
                'text-anchor': 'middle', fill: '#38bdf8', 'font-size': '14', 'font-style': 'italic', 'font-weight': '600'
            }, 'AGUA'));
            svg.appendChild(S('text', {
                x: rectX + rectW / 2, y: wy + 10,
                'text-anchor': 'middle', fill: '#bae6fd', 'font-size': '12'
            }, `V: ${fmt(vars.Vw)} ${u.labelV}  |  W: ${fmt(vars.Ww)} ${u.labelW}`));
        }

        // SÓLIDOS
        svg.appendChild(S('rect', {
            x: rectX, y: ySolids, width: rectW, height: hS,
            fill: 'rgba(217, 119, 6, 0.2)', stroke: colors.solid, 'stroke-width': 1.5
        }));
        if (hS > 20) {
            const sy = ySolids + hS / 2;
            svg.appendChild(S('text', {
                x: rectX + rectW / 2, y: sy - 6,
                'text-anchor': 'middle', fill: '#fbbf24', 'font-size': '14', 'font-style': 'italic', 'font-weight': '600'
            }, 'SÓLIDOS'));
            svg.appendChild(S('text', {
                x: rectX + rectW / 2, y: sy + 10,
                'text-anchor': 'middle', fill: '#fde68a', 'font-size': '12'
            }, `V: ${fmt(vars.Vs)} ${u.labelV}  |  W: ${fmt(vars.Ws)} ${u.labelW}`));
        }

        container.appendChild(svg);
    }

    // EVENTOS
    document.addEventListener('soilDataUpdated', (ev) => {
        const vars = ev.detail.vars;
        const soilType = ev.detail.soilType || 'partially_saturated';
        if (ev.detail.unitInfo) currentUnit = ev.detail.unitInfo;
        updatePhaseDiagram(vars, soilType);
    });

    document.addEventListener('soilDataReset', () => {
        updatePhaseDiagram({});
    });

    // Estado inicial
    updatePhaseDiagram({});
});
