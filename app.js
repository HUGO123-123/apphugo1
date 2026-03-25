/**
 * app.js - Controlador principal de la UI - Versión Rediseñada
 */

document.addEventListener('DOMContentLoaded', () => {
    const soilEngine = new SoilEngine();

    // SISTEMA DE UNIDADES
    const UNIT_SYSTEMS = {
        'g/cm³': {
            label: 'g/cm³', labelW: 'g', labelV: 'cm³',
            rwBase: 1.0, factorDensity: 1.0, factorWeight: 1.0, factorVolume: 1.0
        },
        'kg/m³': {
            label: 'kg/m³', labelW: 'kg', labelV: 'm³',
            rwBase: 1000.0, factorDensity: 1000.0, factorWeight: 0.001, factorVolume: 1e-6
        },
        'kN/m³': {
            label: 'kN/m³', labelW: 'kN', labelV: 'm³',
            rwBase: 9.81, factorDensity: 9.81, factorWeight: 1 / (9.81 * 1000), factorVolume: 1e-6
        },
        'N/m³': {
            label: 'N/m³', labelW: 'N', labelV: 'm³',
            rwBase: 9810.0, factorDensity: 9810.0, factorWeight: 1 / 9810.0, factorVolume: 1e-6
        },
        'lb/ft³': {
            label: 'lb/ft³', labelW: 'lb', labelV: 'ft³',
            rwBase: 62.4, factorDensity: 62.4, factorWeight: 1 / 62.4, factorVolume: 1 / 28316.85
        }
    };

    let activeUnit = UNIT_SYSTEMS['g/cm³'];

    // CAMPOS DE ENTRADA ORGANIZADOS POR CATEGORIA
    const INPUT_FIELDS = [
        { id: 'Wt', label: 'Peso Total (W<sub>t</sub>)', unitType: 'W', category: 'weight' },
        { id: 'Ws', label: 'Peso Sólidos (W<sub>s</sub>)', unitType: 'W', category: 'weight' },
        { id: 'Ww', label: 'Peso Agua (W<sub>w</sub>)', unitType: 'W', category: 'weight' },
        { id: 'Wc', label: 'Peso Cap. Extra (W<sub>c</sub>)', unitType: 'W', extra: true, category: 'weight' },

        { id: 'Vt', label: 'Vol. Total (V<sub>t</sub>)', unitType: 'V', category: 'volume' },
        { id: 'Vs', label: 'Vol. Sólidos (V<sub>s</sub>)', unitType: 'V', category: 'volume' },
        { id: 'Vv', label: 'Vol. Vacíos (V<sub>v</sub>)', unitType: 'V', category: 'volume' },
        { id: 'Vw', label: 'Vol. Agua (V<sub>w</sub>)', unitType: 'V', category: 'volume' },
        { id: 'Va', label: 'Vol. Aire (V<sub>a</sub>)', unitType: 'V', category: 'volume' },
        { id: 'Vc', label: 'Vol. Cap. Extra (V<sub>c</sub>)', unitType: 'V', extra: true, category: 'volume' },

        { id: 'Gs', label: 'Gravedad Específica (G<sub>s</sub>)', unitType: '', category: 'properties' },
        { id: 'e', label: 'Relación de vacíos (e)', unitType: '', category: 'properties' },
        { id: 'n', label: 'Porosidad (n)', unitType: '', category: 'properties' },
        { id: 'S', label: 'Grado Saturación (S)', unitType: '', category: 'properties' },
        { id: 'w', label: 'Humedad (w)', unitType: '', category: 'properties' },
        { id: 'rt', label: 'Dens. Total (γ<sub>t</sub>)', unitType: 'D', category: 'properties' },
        { id: 'rd', label: 'Dens. Seca (γ<sub>d</sub>)', unitType: 'D', category: 'properties' }
    ];

    function getFieldUnit(field) {
        if (field.unitType === 'W') return activeUnit.labelW;
        if (field.unitType === 'V') return activeUnit.labelV;
        if (field.unitType === 'D') return activeUnit.label;
        return '';
    }

    const weightInputsContainer = document.getElementById('weight-inputs');
    const volumeInputsContainer = document.getElementById('volume-inputs');
    const propertiesInputsContainer = document.getElementById('properties-inputs');

    const soilTypeSelect = document.getElementById('soil-type');
    const calculateBtn = document.getElementById('btn-calculate');
    const resetBtn = document.getElementById('btn-reset');
    const procedureContent = document.getElementById('procedure-content');
    const alertModal = document.getElementById('alert-modal');
    const alertMessage = document.getElementById('alert-message');
    const closeModal = document.querySelector('.close-btn');
    const normalizedModeSwitch = document.getElementById('normalized-mode');
    const unitSelector = document.getElementById('unit-selector');

    let lastResult = null;

    unitSelector.addEventListener('change', () => {
        // Now fixed to g/cm3
        activeUnit = UNIT_SYSTEMS['g/cm³'];
        soilEngine.rw = activeUnit.rwBase;
        renderInputs();
        if (lastResult) triggerCalculation();
    });

    normalizedModeSwitch.addEventListener('change', () => {
        if (lastResult) triggerCalculation();
    });

    function renderInputs() {
        if (weightInputsContainer) weightInputsContainer.innerHTML = '';
        if (volumeInputsContainer) volumeInputsContainer.innerHTML = '';
        if (propertiesInputsContainer) propertiesInputsContainer.innerHTML = '';

        const currentType = soilTypeSelect.value;
        const showExtra = currentType === 'extra_layer';

        INPUT_FIELDS.forEach(field => {
            if (field.extra && !showExtra) return;

            let specialValue = '';
            let disabled = '';
            if (currentType === 'saturated') {
                if (field.id === 'S') { specialValue = '1'; disabled = 'disabled'; }
                if (field.id === 'Va') { specialValue = '0'; disabled = 'disabled'; }
            } else if (currentType === 'dry') {
                if (['S', 'Vw', 'Ww', 'w'].includes(field.id)) {
                    specialValue = '0'; disabled = 'disabled';
                }
            }

            const unitLabel = getFieldUnit(field);
            const div = document.createElement('div');
            div.className = 'form-group';
            div.innerHTML = `
                <label for="input-${field.id}">${field.label}</label>
                <div class="input-group">
                    <input type="number" step="any" class="form-control"
                           id="input-${field.id}"
                           placeholder="Desconocido"
                           ${disabled}
                           value="${specialValue}"
                           data-user-value="${specialValue !== '' ? 'true' : 'false'}">
                    ${unitLabel ? `<span class="input-group-text">${unitLabel}</span>` : ''}
                </div>
            `;

            if (field.category === 'weight' && weightInputsContainer) weightInputsContainer.appendChild(div);
            else if (field.category === 'volume' && volumeInputsContainer) volumeInputsContainer.appendChild(div);
            else if (propertiesInputsContainer) propertiesInputsContainer.appendChild(div);
        });

        bindInputEvents();
    }

    function renderFormula(element, texString) {
        katex.render(texString, element, { throwOnError: false, displayMode: true });
    }

    function triggerCalculation() {
        const knowns = {};
        INPUT_FIELDS.forEach(field => {
            const el = document.getElementById(`input-${field.id}`);
            if (el && el.value !== '' && el.dataset.userValue === 'true') {
                knowns[field.id] = parseFloat(el.value);
            }
        });

        const soilType = soilTypeSelect.value;
        const isNormalized = normalizedModeSwitch.value === 'normalized';
        soilEngine.rw = activeUnit.rwBase;
        soilEngine.setKnowns(knowns, soilType, isNormalized);
        const result = soilEngine.solve();
        lastResult = result;

        procedureContent.innerHTML = '';

        if (result.steps.length === 0) {
            procedureContent.innerHTML = `
                <div class="empty-state">
                    <p>No se proporcionaron suficientes datos para calcular variables adicionales o todas ya están resueltas.</p>
                </div>
            `;
        } else {
            // Cuadro de resultados finales
            const finalDiv = document.createElement('div');
            finalDiv.id = 'final-results-box';
            finalDiv.className = 'math-step';
            finalDiv.innerHTML = '<div class="math-step-title">Resultados Finales</div>';

            const summaryGrid = document.createElement('div');
            summaryGrid.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:16px;';

            const showKeys = soilType === 'extra_layer'
                ? ['Wt', 'Vt', 'Ws', 'Vs', 'Ww', 'Vw', 'Va', 'Wc', 'Vc', 'Gs', 'e', 'n', 'S', 'w', 'rt', 'rd']
                : ['Wt', 'Vt', 'Ws', 'Vs', 'Ww', 'Vw', 'Va', 'Gs', 'e', 'n', 'S', 'w', 'rt', 'rd'];

            showKeys.forEach(k => {
                if (result.vars[k] !== null && result.vars[k] !== undefined) {
                    const line = document.createElement('div');
                    line.className = 'result-item';
                    const fMatch = INPUT_FIELDS.find(f => f.id === k);
                    const label = fMatch ? fMatch.label : k;
                    const unit = fMatch ? getFieldUnit(fMatch) : '';
                    line.innerHTML = `
                        <span class="result-label">${label}</span>
                        <span class="result-value">${result.vars[k].toFixed(4)} <span style="font-size:0.8em; color:var(--text-muted); font-weight:normal;">${unit}</span></span>
                    `;
                    summaryGrid.appendChild(line);
                }
            });

            finalDiv.appendChild(summaryGrid);
            procedureContent.appendChild(finalDiv);
        }

        if (result.errors.length > 0) {
            alertMessage.innerHTML = '<ul>' + result.errors.map(e => `<li>${e}</li>`).join('') + '</ul>';
            alertModal.classList.remove('hidden');
        }

        document.dispatchEvent(new CustomEvent('soilDataUpdated', {
            detail: { vars: result.vars, soilType, unitInfo: activeUnit }
        }));
    }

    function bindInputEvents() {
        document.querySelectorAll('.inputs-accordion .form-control').forEach(input => {
            input.removeEventListener('input', handleManualInput);
            input.addEventListener('input', handleManualInput);
        });
    }

    function handleManualInput(e) {
        const target = e.target;
        target.dataset.userValue = target.value !== '' ? 'true' : 'false';
    }

    renderInputs();

    soilTypeSelect.addEventListener('change', () => {
        renderInputs();
        procedureContent.innerHTML = `<div class="empty-state"><div class="icon-placeholder">📊</div><p>Ingrese los datos y presione "Calcular Resultados" para ver los resultados.</p></div>`;
        document.dispatchEvent(new CustomEvent('soilDataReset'));
        lastResult = null;
    });

    calculateBtn.addEventListener('click', triggerCalculation);

    resetBtn.addEventListener('click', () => {
        INPUT_FIELDS.forEach(field => {
            const el = document.getElementById(`input-${field.id}`);
            if (el) {
                el.value = el.disabled ? el.value : '';
                el.dataset.userValue = (el.disabled && el.value !== '') ? 'true' : 'false';
            }
        });
        procedureContent.innerHTML = `<div class="empty-state"><div class="icon-placeholder">📊</div><p>Ingrese los datos y presione "Calcular Resultados" para ver los resultados.</p></div>`;
        document.dispatchEvent(new CustomEvent('soilDataReset'));
        lastResult = null;
    });

    closeModal.addEventListener('click', () => alertModal.classList.add('hidden'));
});
