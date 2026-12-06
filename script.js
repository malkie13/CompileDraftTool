let protocols = [];
let availablePool = [];
let player1Pool = [];
let player2Pool = [];
let draftType = null;
let selectedSets = new Set();
let currentPlayer = 1; // Tracks the current player (1 or 2)
let selectionsRemaining = 0; // Tracks how many selections the current player must make
let blindEliminationPoolSize = 9; // Number of protocols after blind elimination (min 8, max 12)
let randomPlayerCount = 2; // Number of players for Random Draft (1–8)
let randomAllowDuplicates = false; // Whether Random Draft allows cross-player duplicates

// Blind Elimination pool-size constraints
const BLIND_POOL_MIN = 8;
const BLIND_POOL_MAX = 12;
const BLIND_POOL_DEFAULT = 9;

// Random Draft player-count constraints
const RANDOM_PLAYERS_MIN = 1;
const RANDOM_PLAYERS_MAX = 8;
const RANDOM_PLAYERS_DEFAULT = 2;

// Random Draft floor for 6+ players when duplicates are allowed
const RANDOM_DUPLICATE_FLOOR = 15;
const RANDOM_DUPLICATE_FLOOR_PLAYER_THRESHOLD = 6;

// Load protocols.json
fetch('protocols.json')
    .then(response => response.json())
    .then(data => {
        protocols = data;
        initializeSetSelection();
    });

// Build the config-panel radio options once at startup
buildBlindEliminationOptions();
buildRandomDraftOptions();

// Initialize set selection
function initializeSetSelection() {
    const setCheckboxes = document.getElementById('set-checkboxes');
    const sets = new Set(protocols.map(p => p.Set));

    // Sort: MN* before AX*, then numerically within each group
    const sortedSets = Array.from(sets).sort((a, b) => {
        const groupOrder = { MN: 0, AX: 1 };
        const groupA = groupOrder[a.slice(0, 2)] ?? 2;
        const groupB = groupOrder[b.slice(0, 2)] ?? 2;
        if (groupA !== groupB) return groupA - groupB;

        const numA = parseInt(a.slice(2), 10) || 0;
        const numB = parseInt(b.slice(2), 10) || 0;
        return numA - numB;
    });

    // Clear existing checkboxes first
    setCheckboxes.innerHTML = '';

    // Create checkboxes in sorted order
    sortedSets.forEach(set => {
        const label = document.createElement('label');
        label.innerHTML = `<input type="checkbox" value="${set}" checked> ${set}`;
        setCheckboxes.appendChild(label);
    });

    // Dynamically display protocols when sets are selected
    document.querySelectorAll('#set-checkboxes input').forEach(input => {
        input.addEventListener('change', () => {
            selectedSets = new Set([...document.querySelectorAll('#set-checkboxes input:checked')].map(input => input.value));
            displayProtocols();
        });
    });

    // Display protocols initially (all sets selected by default)
    selectedSets = new Set(sortedSets); // Update selectedSets with sorted order
    displayProtocols();

    // Attach event listener to the dynamically created Confirm Sets button
    document.getElementById('confirm-sets').addEventListener('click', confirmSets);
}

// Confirm sets and proceed to drafting process
function confirmSets() {
    selectedSets = new Set([...document.querySelectorAll('#set-checkboxes input:checked')].map(input => input.value));
    availablePool = protocols.filter(p => selectedSets.has(p.Set));

    // Error checking for minimum protocols per draft type
    let required = 0;
    if (draftType === 'standard') {
        required = 7;
    } else if (draftType === 'blind-elimination') {
        required = blindEliminationPoolSize;
    } else if (draftType === 'random') {
        if (randomAllowDuplicates && randomPlayerCount >= RANDOM_DUPLICATE_FLOOR_PLAYER_THRESHOLD) {
            // Duplicates on + 6+ players: floor of 15 protocols
            required = RANDOM_DUPLICATE_FLOOR;
        } else {
            // Otherwise: 3 distinct protocols per player
            required = randomPlayerCount * 3;
        }
    }

    if (availablePool.length < required) {
        alert(`Not enough protocols in the selected sets. Required: ${required}`);
        return;
    }

    document.getElementById('set-selection').classList.add('hidden'); // Hide set selection
    document.getElementById('protocol-display').classList.add('hidden'); // Hide protocol display
    document.getElementById('draft-process').classList.remove('hidden'); // Show drafting process
    startDraftProcess(); // Start the drafting process
}

// Event listeners for draft type selection
document.getElementById('standard-draft').addEventListener('click', () => {
    draftType = 'standard';
    document.getElementById('draft-type').classList.add('hidden'); // Hide draft type selection
    document.getElementById('set-selection').classList.remove('hidden'); // Show set selection
    document.getElementById('set-selection').innerHTML = `
        <h3>Standard Draft - Select Sets</h3>
        <div id="set-checkboxes"></div>
        <button id="confirm-sets">Confirm Sets</button>
        <button id="start-over-button">Start Over</button>
        <div id="protocol-cards"></div>
    `;
    initializeSetSelection(); // Reinitialize set selection
    selectedSets = new Set(protocols.map(p => p.Set)); // Default to all sets
    displayProtocols(); // Display protocols dynamically
});

// --- Config panel mutual exclusion ---

// Ensure only one config panel is visible at a time
function showConfigPanel(panelId) {
    // Hide both first, then reveal the requested one
    hideBlindEliminationConfig();
    hideRandomDraftConfig();
    document.getElementById(panelId).classList.remove('hidden');
}

// --- Blind Elimination config: radio options for pool size ---

// Build the radio options once on page load
function buildBlindEliminationOptions() {
    const container = document.getElementById('blind-elimination-options');
    if (!container) return; // Guard if element not yet present
    container.innerHTML = '';

    for (let size = BLIND_POOL_MIN; size <= BLIND_POOL_MAX; size++) {
        const label = document.createElement('label');
        label.className = 'pool-size-option';

        const radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = 'blind-pool-size';
        radio.value = size;

        const span = document.createElement('span');
        span.textContent = size;

        label.appendChild(radio);
        label.appendChild(span);
        container.appendChild(label);

        // Toggle the .selected class when the radio changes
        radio.addEventListener('change', () => {
            document.querySelectorAll('#blind-elimination-options .pool-size-option').forEach(el => el.classList.remove('selected'));
            label.classList.add('selected');
            document.getElementById('blind-elimination-error').classList.add('hidden');
        });

        // Also respond to clicks on the label for snappier feedback
        label.addEventListener('click', () => {
            radio.checked = true;
            radio.dispatchEvent(new Event('change'));
        });
    }
}

function setBlindEliminationSelection(value) {
    document.querySelectorAll('#blind-elimination-options .pool-size-option').forEach(label => {
        const radio = label.querySelector('input[type="radio"]');
        if (radio.value === String(value)) {
            radio.checked = true;
            label.classList.add('selected');
        } else {
            radio.checked = false;
            label.classList.remove('selected');
        }
    });
}

function showBlindEliminationConfig() {
    const error = document.getElementById('blind-elimination-error');

    error.textContent = '';
    error.classList.add('hidden');

    // Pre-select the default each time the panel opens
    setBlindEliminationSelection(BLIND_POOL_DEFAULT);

    showConfigPanel('blind-elimination-config');

    // Focus the selected radio for keyboard users
    const selectedRadio = document.querySelector('input[name="blind-pool-size"]:checked');
    if (selectedRadio) selectedRadio.focus();
}

function hideBlindEliminationConfig() {
    document.getElementById('blind-elimination-config').classList.add('hidden');
}

function proceedWithBlindElimination(poolSize) {
    if (draftType === 'random') return; // stale handler guard
    blindEliminationPoolSize = poolSize;
    draftType = 'blind-elimination';

    document.getElementById('draft-type').classList.add('hidden');
    document.getElementById('set-selection').classList.remove('hidden');
    document.getElementById('set-selection').innerHTML = `
        <h3>Blind Elimination Draft - Select Sets</h3>
        <p>Pool size after blind elimination: <b>${blindEliminationPoolSize}</b></p>
        <div id="set-checkboxes"></div>
        <button id="confirm-sets">Confirm Sets</button>
        <button id="start-over-button">Start Over</button>
        <div id="protocol-cards"></div>
    `;
    initializeSetSelection();
    selectedSets = new Set(protocols.map(p => p.Set));
    displayProtocols();
}

// --- Blind Elimination config event listeners ---

document.getElementById('blind-elimination-draft').addEventListener('click', () => {
    showBlindEliminationConfig();
});

document.getElementById('blind-elimination-cancel').addEventListener('click', () => {
    hideBlindEliminationConfig();
});

document.getElementById('blind-elimination-confirm').addEventListener('click', () => {
    const selected = document.querySelector('input[name="blind-pool-size"]:checked');
    const error = document.getElementById('blind-elimination-error');

    if (!selected) {
        error.textContent = 'Please select a pool size before continuing.';
        error.classList.remove('hidden');
        return;
    }

    const poolSize = Number(selected.value);
    if (!Number.isInteger(poolSize) || poolSize < BLIND_POOL_MIN || poolSize > BLIND_POOL_MAX) {
        error.textContent = `Please select a number between ${BLIND_POOL_MIN} and ${BLIND_POOL_MAX}.`;
        error.classList.remove('hidden');
        return;
    }

    error.classList.add('hidden');
    proceedWithBlindElimination(poolSize);
});

// Keyboard: Enter confirms, Escape cancels while the config panel is open
document.getElementById('blind-elimination-config').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        document.getElementById('blind-elimination-confirm').click();
    } else if (e.key === 'Escape') {
        e.preventDefault();
        hideBlindEliminationConfig();
    }
});

// --- Random Draft config: radio options for player count ---

function buildRandomDraftOptions() {
    const container = document.getElementById('random-draft-options');
    if (!container) return;
    container.innerHTML = '';

    for (let count = RANDOM_PLAYERS_MIN; count <= RANDOM_PLAYERS_MAX; count++) {
        const label = document.createElement('label');
        label.className = 'pool-size-option';

        const radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = 'random-player-count';
        radio.value = count;

        const span = document.createElement('span');
        span.textContent = count;

        label.appendChild(radio);
        label.appendChild(span);
        container.appendChild(label);

        radio.addEventListener('change', () => {
            document.querySelectorAll('#random-draft-options .pool-size-option').forEach(el => el.classList.remove('selected'));
            label.classList.add('selected');
            document.getElementById('random-draft-error').classList.add('hidden');
        });

        label.addEventListener('click', () => {
            radio.checked = true;
            radio.dispatchEvent(new Event('change'));
        });
    }
}

function setRandomDraftSelection(value) {
    document.querySelectorAll('#random-draft-options .pool-size-option').forEach(label => {
        const radio = label.querySelector('input[type="radio"]');
        if (radio.value === String(value)) {
            radio.checked = true;
            label.classList.add('selected');
        } else {
            radio.checked = false;
            label.classList.remove('selected');
        }
    });
}

function showRandomDraftConfig() {
    const error = document.getElementById('random-draft-error');

    error.textContent = '';
    error.classList.add('hidden');

    setRandomDraftSelection(RANDOM_PLAYERS_DEFAULT);

    // Reset the duplicates toggle to off each time the panel opens
    const duplicatesToggle = document.getElementById('random-allow-duplicates');
    if (duplicatesToggle) duplicatesToggle.checked = false;

    showConfigPanel('random-draft-config');

    const selectedRadio = document.querySelector('input[name="random-player-count"]:checked');
    if (selectedRadio) selectedRadio.focus();
}

function hideRandomDraftConfig() {
    document.getElementById('random-draft-config').classList.add('hidden');
}

function proceedWithRandomDraft(playerCount, allowDuplicates) {
    if (draftType === 'blind-elimination') return; // stale handler guard
    randomPlayerCount = playerCount;
    randomAllowDuplicates = allowDuplicates;
    draftType = 'random';

    document.getElementById('draft-type').classList.add('hidden');
    document.getElementById('set-selection').classList.remove('hidden');

    const duplicatesNote = allowDuplicates
        ? ' &mdash; cross-player duplicates allowed'
        : '';

    // Requirement label:
    // - Duplicates off: "X or more" where X = players * 3
    // - Duplicates on + 6+ players: "15 or more"
    // - Duplicates on + 1–5 players: "X or more" where X = players * 3
    const showFloor = allowDuplicates && playerCount >= RANDOM_DUPLICATE_FLOOR_PLAYER_THRESHOLD;
    const requirementValue = showFloor
        ? RANDOM_DUPLICATE_FLOOR
        : playerCount * 3;

    document.getElementById('set-selection').innerHTML = `
        <h3>Random Draft - Select Sets</h3>
        <p>Players: <b>${randomPlayerCount}</b> &mdash; protocols required: <b>${requirementValue} or more</b>${duplicatesNote}</p>
        <div id="set-checkboxes"></div>
        <button id="confirm-sets">Confirm Sets</button>
        <button id="start-over-button">Start Over</button>
        <div id="protocol-cards"></div>
    `;
    initializeSetSelection();
    selectedSets = new Set(protocols.map(p => p.Set));
    displayProtocols();
}

// --- Random Draft config event listeners ---

document.getElementById('random-draft').addEventListener('click', () => {
    showRandomDraftConfig();
});

document.getElementById('random-draft-cancel').addEventListener('click', () => {
    hideRandomDraftConfig();
});

document.getElementById('random-draft-confirm').addEventListener('click', () => {
    const selected = document.querySelector('input[name="random-player-count"]:checked');
    const error = document.getElementById('random-draft-error');

    if (!selected) {
        error.textContent = 'Please select a number of players before continuing.';
        error.classList.remove('hidden');
        return;
    }

    const playerCount = Number(selected.value);
    if (!Number.isInteger(playerCount) || playerCount < RANDOM_PLAYERS_MIN || playerCount > RANDOM_PLAYERS_MAX) {
        error.textContent = `Please select a number between ${RANDOM_PLAYERS_MIN} and ${RANDOM_PLAYERS_MAX}.`;
        error.classList.remove('hidden');
        return;
    }

    const allowDuplicates = document.getElementById('random-allow-duplicates').checked;

    error.classList.add('hidden');
    proceedWithRandomDraft(playerCount, allowDuplicates);
});

document.getElementById('random-draft-config').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        document.getElementById('random-draft-confirm').click();
    } else if (e.key === 'Escape') {
        e.preventDefault();
        hideRandomDraftConfig();
    }
});

// Display protocols dynamically
function displayProtocols() {
    const protocolCards = document.getElementById('protocol-cards');
    protocolCards.innerHTML = ''; // Clear previous content
    const filteredProtocols = protocols.filter(p => selectedSets.has(p.Set));
    filteredProtocols.forEach(protocol => {
        const card = document.createElement('div');
        card.className = `protocol-card ${protocol.Protocol.toLowerCase().replace(/\s+/g, '-')}`; // Add protocol-specific class
        card.innerHTML = `
            <strong>${protocol.Protocol}</strong><br>
            ${protocol.Top}<br>
            ${protocol.Bottom}<br>
            <em><b>Set: ${protocol.Set}</b></em>
        `;
        protocolCards.appendChild(card);
    });
}

// Start the drafting process
function startDraftProcess() {
    const draftActions = document.getElementById('draft-actions');

    if (draftType === 'standard') {
        standardDraft();
    } else if (draftType === 'blind-elimination') {
        blindEliminationDraft();
    } else if (draftType === 'random') {
        randomDraft();
    }
}

// Standard Draft logic
function standardDraft() {
    const draftActions = document.getElementById('draft-actions');

    if (currentPlayer === 1) {
        if (player1Pool.length === 0) {
            selectionsRemaining = 1; // Player 1 selects 1 protocol
        } else if (player1Pool.length === 1) {
            selectionsRemaining = 2; // Player 1 selects 2 protocols
        }
    } else if (currentPlayer === 2) {
        if (player2Pool.length === 0) {
            selectionsRemaining = 2; // Player 2 selects 2 protocols
        } else if (player2Pool.length === 2) {
            selectionsRemaining = 1; // Player 2 selects 1 protocol
        }
    }

    draftActions.innerHTML = `<p>Player ${currentPlayer}'s turn. <br>Select ${selectionsRemaining} protocol(s):</p>`;

    // Display available protocols for selection
    availablePool.forEach((protocol, index) => {
        const card = document.createElement('div');
        card.className = `protocol-card ${protocol.Protocol.toLowerCase().replace(/\s+/g, '-')}`; // Add protocol-specific class
        card.innerHTML = `
            <strong>${protocol.Protocol}</strong><br>
            ${protocol.Top}<br>
            ${protocol.Bottom}<br>
            <em><b>Set: ${protocol.Set}</b></em>
        `;

        // Add click event to select the protocol
        card.addEventListener('click', () => {
            if (currentPlayer === 1) {
                player1Pool.push(protocol); // Add to Player 1's pool
            } else {
                player2Pool.push(protocol); // Add to Player 2's pool
            }
            availablePool.splice(index, 1); // Remove from available pool
            selectionsRemaining--;

            // Check if the current player's turn is complete
            if (selectionsRemaining === 0) {
                // Switch players
                currentPlayer = currentPlayer === 1 ? 2 : 1;

                // Check if drafting is complete
                if (player1Pool.length + player2Pool.length === 6) {
                    endDraft();
                } else {
                    standardDraft(); // Continue drafting
                }
            } else {
                standardDraft(); // Continue current player's turn
            }
        });

        draftActions.appendChild(card);
    });
}

// Blind Elimination Draft logic
function blindEliminationDraft() {
    const draftActions = document.getElementById('draft-actions');

    // Randomly eliminate down to the chosen pool size
    while (availablePool.length > blindEliminationPoolSize) {
        const randomIndex = Math.floor(Math.random() * availablePool.length);
        availablePool.splice(randomIndex, 1);
    }

    // Prompt Player 1 to eliminate 1 protocol
    if (currentPlayer === 1) {
        draftActions.innerHTML = `<p>Player 1's turn.<br> Select 1 protocol to eliminate:</p><br>`;
    }
    // Prompt Player 2 to eliminate 1 protocol
    else if (currentPlayer === 2) {
        draftActions.innerHTML = `<p>Player 2's turn.<br> Select 1 protocol to eliminate:</p>`;
    }

    // Display available protocols for elimination
    availablePool.forEach((protocol, index) => {
        const card = document.createElement('div');
        card.className = `protocol-card ${protocol.Protocol.toLowerCase().replace(/\s+/g, '-')}`; // Add protocol-specific class
        card.innerHTML = `
            <strong>${protocol.Protocol}</strong><br>
            ${protocol.Top}<br>
            ${protocol.Bottom}<br>
            <em><b>Set: ${protocol.Set}</b></em>
        `;

        // Add click event to eliminate the protocol
        card.addEventListener('click', () => {
            availablePool.splice(index, 1); // Eliminate the selected protocol
            currentPlayer = currentPlayer === 1 ? 2 : 1; // Switch players

            // Check if elimination phase is complete
            // After both players eliminate once, the pool reaches (poolSize - 2).
            // With poolSize >= 8, that's >= 6, so standardDraft() always has enough.
            if (availablePool.length === blindEliminationPoolSize - 2) {
                standardDraft(); // Proceed to standard draft
            } else {
                blindEliminationDraft(); // Continue elimination
            }
        });

        draftActions.appendChild(card);
    });
}

// Random Draft logic: deal 3 protocols to each player
// - Duplicates off: sample without replacement across the whole pool
// - Duplicates on: each player samples 3 distinct protocols from the full pool
function randomDraft() {
    let pools;

    if (randomAllowDuplicates) {
        // Each player draws 3 distinct protocols from the full pool.
        // Cross-player overlaps are permitted. With 6+ players the pool
        // is guaranteed to be at least 15 (see confirmSets), so every
        // slice(0, 3) returns exactly 3 cards.
        pools = [];
        for (let p = 0; p < randomPlayerCount; p++) {
            const shuffled = availablePool.slice();
            for (let i = shuffled.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
            }
            pools.push(shuffled.slice(0, 3));
        }
    } else {
        // Single shuffle, deal disjoint chunks — no duplicates anywhere.
        // Pool is guaranteed to be >= players * 3 by confirmSets.
        const shuffled = availablePool.slice();
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        pools = [];
        for (let p = 0; p < randomPlayerCount; p++) {
            pools.push(shuffled.slice(p * 3, p * 3 + 3));
        }
    }

    endRandomDraft(pools);
}

// Render Random Draft results
function endRandomDraft(pools) {
    const results = document.getElementById('results');
    const draftProcess = document.getElementById('draft-process');

    availablePool = [];
    draftProcess.classList.add('hidden');

    // Build one section per player
    const poolsHtml = pools.map((pool, idx) => `
        <h4>Player ${idx + 1} Pool</h4>
        <div id="player${idx + 1}-pool">
            ${pool.map(p => `
                <div class="protocol-card ${p.Protocol.toLowerCase().replace(/\s+/g, '-')}">
                    <strong>${p.Protocol}</strong><br>
                    ${p.Top}<br>
                    ${p.Bottom}<br>
                    <em><b>Set: ${p.Set}</b></em>
                </div>
            `).join('')}
        </div>
    `).join('');

    results.classList.remove('hidden');
    results.innerHTML = `
        <h3>Random Draft Results</h3>
        ${poolsHtml}
        <button id="start-over-button">Start Over</button>
    `;
}

// End the draft and display results
function endDraft() {
    const results = document.getElementById('results');
    const draftProcess = document.getElementById('draft-process');

    // Clear the available pool and hide the draft process UI
    availablePool = [];
    draftProcess.classList.add('hidden');

    // Display results
    results.classList.remove('hidden');
    results.innerHTML = `
        <h3>Draft Results</h3>
        <h4>Player 1 Pool</h4>
        <div id="player1-pool">
            ${player1Pool.map(p => `
                <div class="protocol-card ${p.Protocol.toLowerCase().replace(/\s+/g, '-')}">
                    <strong>${p.Protocol}</strong><br>
                    ${p.Top}<br>
                    ${p.Bottom}<br>
                    <em><b>Set: ${p.Set}</b></em>
                </div>
            `).join('')}
        </div>
        <h4>Player 2 Pool</h4>
        <div id="player2-pool">
            ${player2Pool.map(p => `
                <div class="protocol-card ${p.Protocol.toLowerCase().replace(/\s+/g, '-')}">
                    <strong>${p.Protocol}</strong><br>
                    ${p.Top}<br>
                    ${p.Bottom}<br>
                    <em><b>Set: ${p.Set}</b></em>
                </div>
            `).join('')}
        </div>
        <button id="start-over-button">Start Over</button>
    `;
}

// Reset the app to its initial state
function resetApp() {
    // Reset state variables (except protocols)
    availablePool = [];
    player1Pool = [];
    player2Pool = [];
    draftType = null;
    selectedSets = new Set();
    currentPlayer = 1;
    selectionsRemaining = 0;
    blindEliminationPoolSize = BLIND_POOL_DEFAULT;
    randomPlayerCount = RANDOM_PLAYERS_DEFAULT;
    randomAllowDuplicates = false;

    // Reset the UI
    document.getElementById('draft-type').classList.remove('hidden');
    hideBlindEliminationConfig();
    hideRandomDraftConfig();
    document.getElementById('set-selection').classList.add('hidden');
    document.getElementById('protocol-display').classList.add('hidden');
    document.getElementById('draft-process').classList.add('hidden');
    document.getElementById('results').classList.add('hidden');

    // Clear the results section's inner HTML
    document.getElementById('results').innerHTML = '';

    // Reinitialize set selection
    initializeSetSelection();
}

// Add event listener for the "Start Over" button
document.addEventListener('click', function (event) {
    if (event.target && event.target.id === 'start-over-button') {
        resetApp();
    }
});