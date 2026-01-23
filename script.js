// Application State
let appState = {
    currentTab: 'tutorial',
    currentTutorialStep: 1,
    selectedComponent: null,
    canvasComponents: [],
    connections: [],
    draggedComponent: null,
    componentIdCounter: 1
};

// Component Templates
const componentTemplates = {
    'heat-engine': {
        name: 'Heat Engine',
        properties: {
            efficiency: { value: 0.3, unit: '', label: 'Efficiency (η)', min: 0, max: 1 },
            workOutput: { value: 100, unit: 'J', label: 'Work Output (W)', min: 0 },
            heatInput: { value: 333, unit: 'J', label: 'Heat Input (Qₕ)', min: 0 }
        },
        calculations: ['efficiency', 'heatRejected']
    },
    'heat-pump': {
        name: 'Heat Pump',
        properties: {
            cop: { value: 3.5, unit: '', label: 'COP', min: 1 },
            workInput: { value: 100, unit: 'J', label: 'Work Input (W)', min: 0 },
            heatOutput: { value: 350, unit: 'J', label: 'Heat Output (Qₕ)', min: 0 }
        },
        calculations: ['cop', 'heatInput']
    },
    'refrigerator': {
        name: 'Refrigerator',
        properties: {
            cop: { value: 2.5, unit: '', label: 'COP', min: 1 },
            workInput: { value: 100, unit: 'J', label: 'Work Input (W)', min: 0 },
            heatRemoved: { value: 250, unit: 'J', label: 'Heat Removed (Qc)', min: 0 }
        },
        calculations: ['cop', 'heatRejected']
    },
    'hot-reservoir': {
        name: 'Hot Reservoir',
        properties: {
            temperature: { value: 500, unit: 'K', label: 'Temperature (Tₕ)', min: 273 }
        },
        calculations: []
    },
    'cold-reservoir': {
        name: 'Cold Reservoir',
        properties: {
            temperature: { value: 300, unit: 'K', label: 'Temperature (Tc)', min: 273 }
        },
        calculations: []
    }
};

// Initialize Application
document.addEventListener('DOMContentLoaded', function () {
    initializeTabNavigation();
    initializeTutorial();
    initializeDragAndDrop();
    initializeCanvas();
    setupEventListeners();
});

// Tab Navigation
function initializeTabNavigation() {
    const tabButtons = document.querySelectorAll('.tab-button');
    const tabContents = document.querySelectorAll('.tab-content');

    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            const tabName = button.dataset.tab;
            switchTab(tabName);
        });
    });
}

function switchTab(tabName) {
    // Update tab buttons
    document.querySelectorAll('.tab-button').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

    // Update tab content
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById(`${tabName}-tab`).classList.add('active');

    appState.currentTab = tabName;

    // Add fade-in animation
    document.getElementById(`${tabName}-tab`).classList.add('fade-in');
    setTimeout(() => {
        document.getElementById(`${tabName}-tab`).classList.remove('fade-in');
    }, 500);
}

// Tutorial System
function initializeTutorial() {
    const prevBtn = document.getElementById('prev-step');
    const nextBtn = document.getElementById('next-step');
    const startPracticeBtn = document.getElementById('start-practice');

    prevBtn.addEventListener('click', () => {
        if (appState.currentTutorialStep > 1) {
            appState.currentTutorialStep--;
            updateTutorialStep();
        }
    });

    nextBtn.addEventListener('click', () => {
        if (appState.currentTutorialStep < 3) {
            appState.currentTutorialStep++;
            updateTutorialStep();
        }
    });

    startPracticeBtn.addEventListener('click', () => {
        switchTab('practice');
    });

    updateTutorialStep();
}

function updateTutorialStep() {
    // Hide all steps
    document.querySelectorAll('.step').forEach(step => {
        step.classList.remove('active');
    });

    // Show current step
    document.querySelector(`[data-step="${appState.currentTutorialStep}"]`).classList.add('active');

    // Update navigation buttons
    const prevBtn = document.getElementById('prev-step');
    const nextBtn = document.getElementById('next-step');
    
    // Hide Previous button on first step, show it on others
    if (appState.currentTutorialStep === 1) {
        prevBtn.style.display = 'none';
    } else {
        prevBtn.style.display = 'inline-block';
        prevBtn.disabled = false;
    }
    
    // Hide Next button on last step
    nextBtn.style.display = appState.currentTutorialStep === 3 ? 'none' : 'inline-block';

    // Show start practice button on last step
    const startPracticeBtn = document.getElementById('start-practice');
    startPracticeBtn.style.display = appState.currentTutorialStep === 3 ? 'inline-block' : 'none';
}// Drag and Drop System
function initializeDragAndDrop() {
    const componentItems = document.querySelectorAll('.component-item');
    const canvas = document.getElementById('diagram-canvas');

    componentItems.forEach(item => {
        item.addEventListener('dragstart', handleDragStart);
    });

    canvas.addEventListener('dragover', handleDragOver);
    canvas.addEventListener('drop', handleDrop);
}

function handleDragStart(e) {
    appState.draggedComponent = e.currentTarget.dataset.type;
}

function handleDragOver(e) {
    e.preventDefault();
}

function handleDrop(e) {
    e.preventDefault();

    if (appState.draggedComponent) {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        createCanvasComponent(appState.draggedComponent, x, y);
        appState.draggedComponent = null;
    }
}

// Canvas Management
function initializeCanvas() {
    const canvas = document.getElementById('diagram-canvas');

    // Create SVG for connections
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.style.position = 'absolute';
    svg.style.top = '0';
    svg.style.left = '0';
    svg.style.width = '100%';
    svg.style.height = '100%';
    svg.style.pointerEvents = 'none';
    svg.style.zIndex = '1';

    // Create arrow marker
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    const marker = document.createElementNS('http://www.w3.org/2000/svg', 'marker');
    marker.setAttribute('id', 'arrowhead');
    marker.setAttribute('markerWidth', '10');
    marker.setAttribute('markerHeight', '7');
    marker.setAttribute('refX', '9');
    marker.setAttribute('refY', '3.5');
    marker.setAttribute('orient', 'auto');

    const polygon = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    polygon.setAttribute('points', '0 0, 10 3.5, 0 7');
    polygon.setAttribute('fill', '#1d2757');

    marker.appendChild(polygon);
    defs.appendChild(marker);
    svg.appendChild(defs);
    canvas.appendChild(svg);
}

function createCanvasComponent(type, x, y) {
    const template = componentTemplates[type];
    if (!template) return;

    const componentDiv = document.createElement('div');
    componentDiv.className = 'canvas-component';
    componentDiv.style.left = `${x - 50}px`;
    componentDiv.style.top = `${y - 50}px`;
    componentDiv.dataset.type = type;
    componentDiv.dataset.id = appState.componentIdCounter;

    const iconDiv = document.createElement('div');
    iconDiv.className = `component-icon ${type}-icon`;

    const labelDiv = document.createElement('div');
    labelDiv.className = 'component-label';
    labelDiv.textContent = template.name;

    componentDiv.appendChild(iconDiv);
    componentDiv.appendChild(labelDiv);

    // Make component draggable within canvas
    componentDiv.addEventListener('mousedown', startDrag);
    componentDiv.addEventListener('click', selectComponent);

    const canvas = document.getElementById('diagram-canvas');
    canvas.appendChild(componentDiv);

    // Store component data
    const componentData = {
        id: appState.componentIdCounter,
        type: type,
        element: componentDiv,
        properties: JSON.parse(JSON.stringify(template.properties)), // Deep copy
        x: x - 50,
        y: y - 50
    };

    appState.canvasComponents.push(componentData);
    appState.componentIdCounter++;

    // Hide the canvas hint
    const canvasHint = document.querySelector('.canvas-hint');
    if (canvasHint) {
        canvasHint.style.display = 'none';
    }
}

// Component Selection and Properties
function selectComponent(e) {
    e.stopPropagation();

    // Remove selection from other components
    document.querySelectorAll('.canvas-component').forEach(comp => {
        comp.classList.remove('selected');
    });

    // Select this component
    e.currentTarget.classList.add('selected');

    const componentId = parseInt(e.currentTarget.dataset.id);
    const componentData = appState.canvasComponents.find(comp => comp.id === componentId);

    if (componentData) {
        appState.selectedComponent = componentData;
        updatePropertiesPanel(componentData);
    }
}

function updatePropertiesPanel(componentData) {
    const propertiesContent = document.getElementById('properties-content');
    const template = componentTemplates[componentData.type];

    let html = `
        <h4>${template.name} Properties</h4>
        <div class="property-form">
    `;

    Object.keys(componentData.properties).forEach(key => {
        const prop = componentData.properties[key];
        html += `
            <div class="form-group">
                <label for="${key}-input">${prop.label}</label>
                <input 
                    type="number" 
                    id="${key}-input" 
                    value="${prop.value}" 
                    min="${prop.min || 0}"
                    max="${prop.max || ''}"
                    step="0.1"
                    data-property="${key}"
                >
                <small>${prop.unit}</small>
            </div>
        `;
    });

    html += `
        </div>
        <button onclick="updateComponentProperties()" class="update-properties-btn" 
                style="margin-top: 1rem; padding: 0.5rem 1rem; background: #d13138; color: white; 
                       border: none; border-radius: 6px; cursor: pointer;">
            Update Properties
        </button>
    `;

    propertiesContent.innerHTML = html;

    // Calculate and display results
    performCalculations(componentData);
}

function updateComponentProperties() {
    if (!appState.selectedComponent) return;

    const inputs = document.querySelectorAll('.property-form input');
    inputs.forEach(input => {
        const property = input.dataset.property;
        const value = parseFloat(input.value);
        if (!isNaN(value) && appState.selectedComponent.properties[property]) {
            appState.selectedComponent.properties[property].value = value;
        }
    });

    performCalculations(appState.selectedComponent);
}

// Calculations System
function performCalculations(componentData) {
    const calculationResults = document.getElementById('calculation-results');
    const template = componentTemplates[componentData.type];
    let resultsHtml = '';

    if (template.calculations.length === 0) {
        calculationResults.innerHTML = '<p>No calculations available for this component.</p>';
        return;
    }

    template.calculations.forEach(calcType => {
        const result = calculateValue(componentData, calcType);
        if (result) {
            resultsHtml += `
                <div class="calculation-result">
                    <h5>${result.name}</h5>
                    <div class="result-value">${result.value} ${result.unit}</div>
                    <small>${result.formula}</small>
                </div>
            `;
        }
    });

    calculationResults.innerHTML = resultsHtml;
}

function calculateValue(componentData, calcType) {
    const props = componentData.properties;

    switch (calcType) {
        case 'efficiency':
            if (componentData.type === 'heat-engine' && props.workOutput && props.heatInput) {
                const efficiency = props.workOutput.value / props.heatInput.value;
                return {
                    name: 'Efficiency',
                    value: efficiency.toFixed(3),
                    unit: '',
                    formula: 'η = W/Qₕ'
                };
            }
            break;

        case 'heatRejected':
            if (componentData.type === 'heat-engine' && props.heatInput && props.workOutput) {
                const heatRejected = props.heatInput.value - props.workOutput.value;
                return {
                    name: 'Heat Rejected',
                    value: heatRejected.toFixed(1),
                    unit: 'J',
                    formula: 'Qc = Qₕ - W'
                };
            }
            if (componentData.type === 'refrigerator' && props.workInput && props.heatRemoved) {
                const heatRejected = props.workInput.value + props.heatRemoved.value;
                return {
                    name: 'Heat Rejected',
                    value: heatRejected.toFixed(1),
                    unit: 'J',
                    formula: 'Qₕ = W + Qc'
                };
            }
            break;

        case 'cop':
            if (componentData.type === 'heat-pump' && props.heatOutput && props.workInput) {
                const cop = props.heatOutput.value / props.workInput.value;
                return {
                    name: 'Coefficient of Performance',
                    value: cop.toFixed(2),
                    unit: '',
                    formula: 'COP = Qₕ/W'
                };
            }
            if (componentData.type === 'refrigerator' && props.heatRemoved && props.workInput) {
                const cop = props.heatRemoved.value / props.workInput.value;
                return {
                    name: 'Coefficient of Performance',
                    value: cop.toFixed(2),
                    unit: '',
                    formula: 'COP = Qc/W'
                };
            }
            break;

        case 'heatInput':
            if (componentData.type === 'heat-pump' && props.heatOutput && props.workInput) {
                const heatInput = props.heatOutput.value - props.workInput.value;
                return {
                    name: 'Heat Input',
                    value: heatInput.toFixed(1),
                    unit: 'J',
                    formula: 'Qc = Qₕ - W'
                };
            }
            break;
    }

    return null;
}

// Component Dragging
let isDragging = false;
let dragOffset = { x: 0, y: 0 };

function startDrag(e) {
    if (e.target.closest('.canvas-component')) {
        isDragging = true;
        const component = e.target.closest('.canvas-component');
        const rect = component.getBoundingClientRect();
        dragOffset.x = e.clientX - rect.left;
        dragOffset.y = e.clientY - rect.top;

        document.addEventListener('mousemove', drag);
        document.addEventListener('mouseup', stopDrag);

        e.preventDefault();
    }
}

function drag(e) {
    if (!isDragging) return;

    const component = document.querySelector('.canvas-component.selected') ||
        document.querySelector('.canvas-component:hover');
    if (!component) return;

    const canvas = document.getElementById('diagram-canvas');
    const canvasRect = canvas.getBoundingClientRect();

    let x = e.clientX - canvasRect.left - dragOffset.x;
    let y = e.clientY - canvasRect.top - dragOffset.y;

    // Keep component within canvas bounds
    x = Math.max(0, Math.min(x, canvas.clientWidth - component.offsetWidth));
    y = Math.max(0, Math.min(y, canvas.clientHeight - component.offsetHeight));

    component.style.left = `${x}px`;
    component.style.top = `${y}px`;

    // Update component data
    const componentId = parseInt(component.dataset.id);
    const componentData = appState.canvasComponents.find(comp => comp.id === componentId);
    if (componentData) {
        componentData.x = x;
        componentData.y = y;
    }
}

function stopDrag() {
    isDragging = false;
    document.removeEventListener('mousemove', drag);
    document.removeEventListener('mouseup', stopDrag);
}

// Event Listeners Setup
function setupEventListeners() {
    // Clear canvas
    document.getElementById('clear-canvas').addEventListener('click', clearCanvas);

    // Save diagram
    document.getElementById('save-diagram').addEventListener('click', saveDiagram);

    // Validate diagram
    document.getElementById('validate-diagram').addEventListener('click', validateDiagram);

    // Practice scenarios
    document.querySelectorAll('.start-scenario').forEach(button => {
        button.addEventListener('click', (e) => {
            const scenario = e.target.closest('.scenario-card').dataset.scenario;
            startScenario(scenario);
        });
    });

    // Click outside to deselect
    document.getElementById('diagram-canvas').addEventListener('click', (e) => {
        if (e.target.id === 'diagram-canvas' || e.target.classList.contains('canvas-background')) {
            document.querySelectorAll('.canvas-component').forEach(comp => {
                comp.classList.remove('selected');
            });
            appState.selectedComponent = null;
            document.getElementById('properties-content').innerHTML =
                '<p>Select a component to view and edit its properties.</p>';
            document.getElementById('calculation-results').innerHTML = '';
        }
    });
}

// Canvas Actions
function clearCanvas() {
    if (confirm('Are you sure you want to clear the canvas? This action cannot be undone.')) {
        const canvas = document.getElementById('diagram-canvas');
        const components = canvas.querySelectorAll('.canvas-component');
        components.forEach(comp => comp.remove());

        appState.canvasComponents = [];
        appState.selectedComponent = null;
        appState.connections = [];

        // Show canvas hint again
        const canvasHint = document.querySelector('.canvas-hint');
        if (canvasHint) {
            canvasHint.style.display = 'block';
        }

        // Clear properties panel
        document.getElementById('properties-content').innerHTML =
            '<p>Select a component to view and edit its properties.</p>';
        document.getElementById('calculation-results').innerHTML = '';
    }
}

function saveDiagram() {
    const diagramData = {
        components: appState.canvasComponents.map(comp => ({
            id: comp.id,
            type: comp.type,
            x: comp.x,
            y: comp.y,
            properties: comp.properties
        })),
        connections: appState.connections,
        timestamp: new Date().toISOString()
    };

    const blob = new Blob([JSON.stringify(diagramData, null, 2)], {
        type: 'application/json'
    });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `thermodynamic-diagram-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    alert('Diagram saved successfully!');
}

function validateDiagram() {
    const validationResults = [];

    // Check for basic thermodynamic principles
    const engines = appState.canvasComponents.filter(comp => comp.type === 'heat-engine');
    const pumps = appState.canvasComponents.filter(comp => comp.type === 'heat-pump');
    const refrigerators = appState.canvasComponents.filter(comp => comp.type === 'refrigerator');

    // Validate efficiency constraints
    engines.forEach(engine => {
        const efficiency = engine.properties.efficiency?.value || 0;
        if (efficiency > 1) {
            validationResults.push({
                type: 'error',
                message: `Heat engine efficiency cannot exceed 100% (current: ${(efficiency * 100).toFixed(1)}%)`
            });
        }
        if (efficiency <= 0) {
            validationResults.push({
                type: 'error',
                message: 'Heat engine efficiency must be positive'
            });
        }
    });

    // Validate COP constraints
    [...pumps, ...refrigerators].forEach(machine => {
        const cop = machine.properties.cop?.value || 0;
        if (machine.type === 'heat-pump' && cop < 1) {
            validationResults.push({
                type: 'error',
                message: 'Heat pump COP cannot be less than 1'
            });
        }
        if (machine.type === 'refrigerator' && cop <= 0) {
            validationResults.push({
                type: 'error',
                message: 'Refrigerator COP must be positive'
            });
        }
    });

    // Display validation results
    if (validationResults.length === 0) {
        alert('✅ Diagram validation passed! All thermodynamic principles are satisfied.');
    } else {
        const errorMessages = validationResults.map(result =>
            `${result.type === 'error' ? '❌' : '⚠️'} ${result.message}`
        ).join('\n');
        alert(`Validation Issues:\n\n${errorMessages}`);
    }
}

// Practice Scenarios
function startScenario(scenario) {
    switchTab('builder');
    clearCanvas();

    setTimeout(() => {
        switch (scenario) {
            case 'heat-engine':
                createScenarioHeatEngine();
                break;
            case 'refrigerator':
                createScenarioRefrigerator();
                break;
            case 'heat-pump':
                createScenarioHeatPump();
                break;
        }
    }, 500);
}

function createScenarioHeatEngine() {
    createCanvasComponent('hot-reservoir', 150, 100);
    createCanvasComponent('heat-engine', 150, 250);
    createCanvasComponent('cold-reservoir', 150, 400);

    // Provide instructions
    alert('Heat Engine Scenario:\n\n1. A heat engine operates between hot and cold reservoirs\n2. Adjust the properties of each component\n3. Calculate the engine efficiency\n4. Try different values to see how efficiency changes');
}

function createScenarioRefrigerator() {
    createCanvasComponent('cold-reservoir', 100, 200);
    createCanvasComponent('refrigerator', 250, 200);
    createCanvasComponent('hot-reservoir', 400, 200);

    alert('Refrigerator Scenario:\n\n1. A refrigerator removes heat from a cold space\n2. Work input drives the cooling process\n3. Calculate the coefficient of performance (COP)\n4. Experiment with different work inputs and cooling loads');
}

function createScenarioHeatPump() {
    createCanvasComponent('cold-reservoir', 100, 300);
    createCanvasComponent('heat-pump', 250, 200);
    createCanvasComponent('hot-reservoir', 400, 100);

    alert('Heat Pump Scenario:\n\n1. A heat pump transfers heat from cold to hot reservoir\n2. Work input enables uphill heat transfer\n3. Calculate the coefficient of performance (COP)\n4. Compare heating COP with cooling COP values');
}

// Utility Functions
function showMessage(message, type = 'info') {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message message-${type}`;
    messageDiv.textContent = message;
    messageDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 1rem 1.5rem;
        border-radius: 8px;
        color: white;
        font-weight: 500;
        z-index: 1000;
        animation: slideIn 0.3s ease-out;
    `;

    switch (type) {
        case 'success':
            messageDiv.style.background = '#48bb78';
            break;
        case 'error':
            messageDiv.style.background = '#e53e3e';
            break;
        default:
            messageDiv.style.background = '#1d2757';
    }

    document.body.appendChild(messageDiv);

    setTimeout(() => {
        messageDiv.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => {
            document.body.removeChild(messageDiv);
        }, 300);
    }, 3000);
}