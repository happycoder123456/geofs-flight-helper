// ==UserScript==
// @name         GeoFS Flight Helper
// @namespace    http://tampermonkey.net/
// @version      6.1
// @description  Approach, Takeoff and Cruise speed helper with wind
// @match        https://www.geo-fs.com/geofs.php*
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    const PLANES = {
        'Select Your Plane': { approach: 70, takeoff: 60, cruise: 90, cruiseAlt: 5000 },
        'Cessna 172': { approach: 65, takeoff: 55, cruise: 110, cruiseAlt: 8000 },
        'Cessna 182': { approach: 70, takeoff: 60, cruise: 140, cruiseAlt: 10000 },
        'Cessna 208': { approach: 75, takeoff: 65, cruise: 180, cruiseAlt: 15000 },
        'Piper Cherokee': { approach: 65, takeoff: 55, cruise: 130, cruiseAlt: 8000 },
        'Piper Cub': { approach: 50, takeoff: 40, cruise: 70, cruiseAlt: 5000 },
        'Piper PA-28': { approach: 65, takeoff: 55, cruise: 120, cruiseAlt: 8000 },
        'Beechcraft King Air': { approach: 70, takeoff: 60, cruise: 260, cruiseAlt: 25000 },
        'Beechcraft Baron': { approach: 75, takeoff: 65, cruise: 200, cruiseAlt: 18000 },
        'P-51 Mustang': { approach: 110, takeoff: 90, cruise: 350, cruiseAlt: 25000 },
        'Spitfire': { approach: 100, takeoff: 80, cruise: 300, cruiseAlt: 20000 },
        'F4U Corsair': { approach: 105, takeoff: 85, cruise: 280, cruiseAlt: 22000 },
        'F-16 Fighting Falcon': { approach: 150, takeoff: 140, cruise: 450, cruiseAlt: 40000 },
        'F-15 Eagle': { approach: 155, takeoff: 145, cruise: 460, cruiseAlt: 45000 },
        'F-18 Hornet': { approach: 145, takeoff: 135, cruise: 420, cruiseAlt: 40000 },
        'F-22 Raptor': { approach: 160, takeoff: 150, cruise: 500, cruiseAlt: 50000 },
        'F-35 Lightning': { approach: 160, takeoff: 150, cruise: 480, cruiseAlt: 45000 },
        'MiG-29': { approach: 150, takeoff: 140, cruise: 440, cruiseAlt: 40000 },
        'Su-27': { approach: 155, takeoff: 145, cruise: 460, cruiseAlt: 42000 },
        'Su-35': { approach: 155, takeoff: 145, cruise: 480, cruiseAlt: 45000 },
        'Boeing 737': { approach: 140, takeoff: 130, cruise: 465, cruiseAlt: 35000 },
        'Boeing 747': { approach: 155, takeoff: 145, cruise: 560, cruiseAlt: 35000 },
        'Boeing 757': { approach: 145, takeoff: 135, cruise: 530, cruiseAlt: 38000 },
        'Boeing 767': { approach: 150, takeoff: 140, cruise: 540, cruiseAlt: 36000 },
        'Boeing 777': { approach: 160, takeoff: 150, cruise: 560, cruiseAlt: 38000 },
        'Boeing 787': { approach: 155, takeoff: 145, cruise: 570, cruiseAlt: 40000 },
        'Airbus A320': { approach: 140, takeoff: 130, cruise: 470, cruiseAlt: 36000 },
        'Airbus A330': { approach: 150, takeoff: 140, cruise: 540, cruiseAlt: 36000 },
        'Airbus A340': { approach: 155, takeoff: 145, cruise: 530, cruiseAlt: 38000 },
        'Airbus A350': { approach: 155, takeoff: 145, cruise: 570, cruiseAlt: 40000 },
        'Airbus A380': { approach: 160, takeoff: 150, cruise: 560, cruiseAlt: 36000 },
        'CRJ-900': { approach: 130, takeoff: 120, cruise: 470, cruiseAlt: 37000 },
        'E-190': { approach: 135, takeoff: 125, cruise: 470, cruiseAlt: 36000 },
        'Robinson R22': { approach: 45, takeoff: 35, cruise: 60, cruiseAlt: 3000 },
        'Bell 206': { approach: 60, takeoff: 50, cruise: 110, cruiseAlt: 8000 },
        'AS350': { approach: 55, takeoff: 45, cruise: 130, cruiseAlt: 10000 },
        'UH-60 Blackhawk': { approach: 70, takeoff: 60, cruise: 160, cruiseAlt: 12000 },
        'Grob G103': { approach: 45, takeoff: 35, cruise: 60, cruiseAlt: 5000 },
        'Sailplane': { approach: 40, takeoff: 30, cruise: 50, cruiseAlt: 4000 },
        'C-130 Hercules': { approach: 130, takeoff: 120, cruise: 330, cruiseAlt: 25000 },
        'An-225': { approach: 140, takeoff: 130, cruise: 460, cruiseAlt: 30000 }
    };

    let selectedPlane = 'Boeing 777';
    let currentMode = 'approach';
    let isDragging = false;
    let dragOffsetX, dragOffsetY;
    let windScanned = false;

    function scanForWind(obj, path = 'geofs', depth = 0, found = {}) {
        if (depth > 4 || !obj) return found;
        try {
            for (let key in obj) {
                if (typeof key === 'string' && key.toLowerCase().includes('wind')) {
                    let val = obj[key];
                    if (typeof val === 'number' && val !== 0) {
                        found[path + '.' + key] = val;
                    }
                }
                if (typeof obj[key] === 'object' && obj[key] !== null) {
                    scanForWind(obj[key], path + '.' + key, depth + 1, found);
                }
            }
        } catch(e) {}
        return found;
    }

    function createUI() {
        const old = document.getElementById('geofs-helper');
        if (old) old.remove();

        const div = document.createElement('div');
        div.id = 'geofs-helper';
        div.style.cssText = `
            position: fixed; bottom: 30px; left: 30px;
            background: linear-gradient(135deg, rgba(0,20,0,0.95), rgba(0,40,0,0.95));
            color: #0f0; padding: 15px;
            border-radius: 15px; font-family: 'Consolas','Courier New',monospace;
            z-index: 99999; min-width: 210px;
            border: 2px solid #0f0; box-shadow: 0 0 30px rgba(0,255,0,0.3);
            cursor: move; user-select: none;
        `;

        let options = '';
        for (const name of Object.keys(PLANES)) {
            options += `<option value="${name}">${name}</option>`;
        }

        div.innerHTML = `
            <div style="font-size:14px;color:#0f0;border-bottom:1px solid #0f0;padding-bottom:8px;margin-bottom:10px;cursor:move;">
                FLIGHT HELPER
            </div>
            <div style="display:flex;gap:3px;margin-bottom:10px;">
                <button id="btn-takeoff" style="flex:1;padding:6px;background:#111;border:1px solid #444;border-radius:4px;color:#888;cursor:pointer;font-size:10px;">TAKEOFF</button>
                <button id="btn-approach" style="flex:1;padding:6px;background:#222;border:1px solid #0f0;border-radius:4px;color:#0f0;cursor:pointer;font-size:10px;">APPROACH</button>
                <button id="btn-cruise" style="flex:1;padding:6px;background:#111;border:1px solid #444;border-radius:4px;color:#888;cursor:pointer;font-size:10px;">CRUISE</button>
            </div>
            <div style="margin-bottom:10px;">
                <div style="color:#888;font-size:10px;margin-bottom:3px;">AIRCRAFT:</div>
                <select id="plane-select" style="width:100%;padding:6px;background:#111;color:#fff;border:1px solid #0f0;border-radius:4px;font-size:12px;">
                    ${options}
                </select>
            </div>
            <div style="background:rgba(0,0,0,0.4);padding:8px;border-radius:4px;margin-bottom:8px;">
                <div style="display:flex;justify-content:space-between;">
                    <div>
                        <div style="color:#888;font-size:9px;">IDEAL</div>
                        <div style="font-size:20px;color:#0ff;" id="ideal-speed">--</div>
                    </div>
                    <div style="text-align:right;">
                        <div style="color:#888;font-size:9px;">WIND</div>
                        <div style="font-size:14px;color:#fa0;" id="wind-display">--</div>
                    </div>
                </div>
                <div style="color:#666;font-size:9px;margin-top:4px;" id="wind-adjusted"></div>
                <div id="cruise-alt" style="color:#0af;font-size:9px;margin-top:2px;display:none;"></div>
            </div>
            <div style="background:rgba(0,0,0,0.5);padding:8px;border-radius:4px;">
                <div style="color:#888;font-size:10px;">CURRENT</div>
                <div style="font-size:24px;color:#fa0;" id="current-speed">--</div>
            </div>
            <div id="diff" style="text-align:center;margin-top:6px;font-size:13px;color:#888;">
                Diff: --
            </div>
            <div style="margin-top:10px;padding-top:8px;border-top:1px solid #333;">
                <div style="color:#888;font-size:9px;">STATUS</div>
                <div id="status" style="font-size:11px;color:#fff;line-height:1.5;">
                    Select aircraft
                </div>
            </div>
            <div style="margin-top:8px;font-size:9px;color:#444;text-align:center;">
                v6.1 - Wind fix
            </div>
        `;

        document.body.appendChild(div);

        div.addEventListener('mousedown', function(e) {
            if (e.target.tagName === 'SELECT' || e.target.tagName === 'BUTTON') return;
            isDragging = true;
            dragOffsetX = e.clientX - div.offsetLeft;
            dragOffsetY = e.clientY - div.offsetTop;
            div.style.cursor = 'grabbing';
        });

        document.addEventListener('mousemove', function(e) {
            if (isDragging) {
                div.style.left = (e.clientX - dragOffsetX) + 'px';
                div.style.top = (e.clientY - dragOffsetY) + 'px';
                div.style.bottom = 'auto';
            }
        });

        document.addEventListener('mouseup', function() {
            isDragging = false;
            div.style.cursor = 'move';
        });

        document.getElementById('btn-takeoff').addEventListener('click', function() {
            currentMode = 'takeoff';
            updateButtons();
            updateSpeed();
        });

        document.getElementById('btn-approach').addEventListener('click', function() {
            currentMode = 'approach';
            updateButtons();
            updateSpeed();
        });

        document.getElementById('btn-cruise').addEventListener('click', function() {
            currentMode = 'cruise';
            updateButtons();
            updateSpeed();
        });

        document.getElementById('plane-select').addEventListener('change', function() {
            selectedPlane = this.value;
            updateSpeed();
        });
    }

    function updateButtons() {
        const modes = ['takeoff', 'approach', 'cruise'];
        modes.forEach(mode => {
            const btn = document.getElementById('btn-' + mode);
            if (currentMode === mode) {
                btn.style.background = '#222';
                btn.style.borderColor = '#0f0';
                btn.style.color = '#0f0';
            } else {
                btn.style.background = '#111';
                btn.style.borderColor = '#444';
                btn.style.color = '#888';
            }
        });
    }

    function getWindData() {
        let windSpeed = 0;
        let windDir = 0;
        let heading = 0;

        try {
            if (typeof geofs !== 'undefined') {
                // First scan - find all wind-related values
                if (!windScanned) {
                    console.log('=== SCANNING FOR WIND ===');
                    let windProps = scanForWind(geofs);
                    console.log('Found wind properties:', windProps);
                    
                    // Also check window for any weather objects
                    for (let key in window) {
                        try {
                            if (key.toLowerCase().includes('wind') || key.toLowerCase().includes('weather')) {
                                let val = window[key];
                                if (typeof val === 'object' && val !== null) {
                                    console.log('Window.' + key + ':', val);
                                }
                            }
                        } catch(e) {}
                    }
                    windScanned = true;
                }

                // Try to find wind in animation values (includes wind data)
                if (geofs.animation && geofs.animation.values) {
                    const vals = geofs.animation.values;
                    
                    // Check for wind in animation values
                    if (vals.windSpeed !== undefined && typeof vals.windSpeed === 'number') {
                        windSpeed = vals.windSpeed;
                        console.log('Found wind in animation.values.windSpeed:', windSpeed);
                    }
                    if (vals.windDirection !== undefined && typeof vals.windDirection === 'number') {
                        windDir = vals.windDirection;
                    }
                    
                    // Get heading
                    heading = vals.heading360 || vals.heading || 0;
                }

                // If not found, check environment 
                if (windSpeed === 0 && geofs.environment) {
                    // Check various possible paths
                    const envPaths = ['weather', 'wind', 'currentWeather'];
                    for (let p of envPaths) {
                        if (geofs.environment[p]) {
                            if (geofs.environment[p].windSpeed) {
                                windSpeed = geofs.environment[p].windSpeed;
                                windDir = geofs.environment[p].windDirection || 0;
                                console.log('Found wind at environment.' + p + ':', windSpeed);
                                break;
                            }
                        }
                    }
                }
            }
        } catch(e) {
            console.log('Wind error:', e);
        }

        // Calculate headwind component
        let angleDiff = (windDir - heading) * Math.PI / 180;
        let headwind = windSpeed * Math.cos(angleDiff);

        return { windSpeed, windDir, heading, headwind };
    }

    function getAdjustedSpeed(baseSpeed, headwind, mode) {
        if (mode === 'cruise') {
            return Math.round(baseSpeed + (headwind * 0.3));
        }
        return Math.round(baseSpeed + headwind);
    }

    function updateSpeed() {
        const data = PLANES[selectedPlane];
        
        let baseIdeal;
        if (currentMode === 'approach') baseIdeal = data.approach;
        else if (currentMode === 'takeoff') baseIdeal = data.takeoff;
        else baseIdeal = data.cruise;

        const wind = getWindData();
        const adjustedIdeal = getAdjustedSpeed(baseIdeal, wind.headwind, currentMode);

        document.getElementById('ideal-speed').textContent = adjustedIdeal;
        
        // Display wind - if windSpeed is very small, show it in m/s (GeoFS internal)
        let displayWind = wind.windSpeed;
        if (displayWind > 0 && displayWind < 5) {
            // Might be in m/s, convert to knots
            displayWind = displayWind * 1.944;
        }
        document.getElementById('wind-display').textContent = displayWind > 2 ? `${Math.round(displayWind)}kts @ ${Math.round(wind.windDir)}` : 'Calm';

        const windInfo = document.getElementById('wind-adjusted');
        
        if (displayWind > 2) {
            let hw = Math.round(wind.headwind);
            if (currentMode === 'cruise') hw = Math.round(hw * 0.3);
            
            if (hw > 0) {
                windInfo.textContent = `+${hw} kts headwind`;
                windInfo.style.color = '#0f0';
            } else {
                windInfo.textContent = `${hw} kts tailwind`;
                windInfo.style.color = '#f55';
            }
        } else {
            windInfo.textContent = 'No wind';
            windInfo.style.color = '#666';
        }

        const cruiseAlt = document.getElementById('cruise-alt');
        cruiseAlt.style.display = currentMode === 'cruise' ? 'block' : 'none';
        if (currentMode === 'cruise') cruiseAlt.textContent = `Cruise Alt: ${data.cruiseAlt} ft`;

        let speed = null;
        let alt = null;
        let vs = null;

        try {
            if (typeof geofs !== 'undefined' && geofs.animation && geofs.animation.values) {
                const vals = geofs.animation.values;
                if (typeof vals.kias === 'number' && vals.kias > 30) {
                    speed = Math.round(vals.kias);
                }
                else if (typeof vals.groundSpeed === 'number' && vals.groundSpeed > 30) {
                    speed = Math.round(vals.groundSpeed);
                }
                if (typeof vals.altitude === 'number') {
                    alt = Math.round(vals.altitude);
                }
                if (typeof vals.verticalSpeed === 'number') {
                    vs = Math.round(vals.verticalSpeed);
                }
            }
        } catch(e) {}

        const speedEl = document.getElementById('current-speed');
        const diffEl = document.getElementById('diff');
        const statusEl = document.getElementById('status');

        if (speed !== null && speed > 30) {
            speedEl.textContent = speed;

            if (adjustedIdeal) {
                const diff = speed - adjustedIdeal;
                diffEl.textContent = `Diff: ${diff > 0 ? '+' : ''}${diff} kts`;
                diffEl.style.color = Math.abs(diff) > 15 ? '#f55' : '#0f0';

                let status = [];

                if (currentMode === 'takeoff') {
                    if (diff < -20) status.push('BELOW Rotate');
                    else if (diff < -10) status.push('Almost rotate');
                    else if (diff > 20) status.push('TOO FAST');
                    else if (diff > 10) status.push('Slightly fast');
                    else status.push('Ready for TO');
                    if (alt !== null) {
                        if (alt < 500) status.push('On runway');
                        else if (alt < 1000) status.push('Climbing');
                        else if (alt < 3000) status.push('Continue climb');
                        else status.push('Departing');
                    }
                } 
                else if (currentMode === 'approach') {
                    if (diff > 20) status.push('TOO FAST');
                    else if (diff > 10) status.push('Slightly fast');
                    else if (diff < -20) status.push('TOO SLOW');
                    else if (diff < -10) status.push('Slightly slow');
                    else status.push('Good approach');
                    if (alt !== null) {
                        if (alt > 3000) status.push('Descent');
                        else if (alt > 1500) status.push('Begin APP');
                        else if (alt > 500) status.push('Slow down');
                        else if (alt > 100) status.push('Flare/Land');
                    }
                } 
                else {
                    if (diff > 30) status.push('TOO FAST - Descend');
                    else if (diff > 15) status.push('Slightly fast');
                    else if (diff < -30) status.push('TOO SLOW - Climb');
                    else if (diff < -15) status.push('Slightly slow');
                    else status.push('Optimal cruise');
                    
                    if (alt !== null && data.cruiseAlt) {
                        let altDiff = alt - data.cruiseAlt;
                        if (altDiff > 2000) status.push('Descend to FL' + Math.round(data.cruiseAlt/100));
                        else if (altDiff > 500) status.push('Slightly high');
                        else if (altDiff < -2000) status.push('Climb to FL' + Math.round(data.cruiseAlt/100));
                        else if (altDiff < -500) status.push('Slightly low');
                        else status.push('At cruise alt');
                    }
                    
                    if (vs !== null) {
                        if (vs > 500) status.push('Climbing');
                        else if (vs < -500) status.push('Descending');
                        else status.push('Level flight');
                    }
                }

                statusEl.innerHTML = status.join('<br>');
            }
        } else {
            speedEl.textContent = '--';
            statusEl.textContent = 'Waiting for data...';
        }
    }

    let tries = 0;
    const init = setInterval(() => {
        const canvas = document.querySelector('canvas');
        if (canvas || tries > 20) {
            clearInterval(init);
            createUI();
            updateButtons();

            const select = document.getElementById('plane-select');
            if (select) select.value = selectedPlane;

            setInterval(updateSpeed, 500);
        }
        tries++;
    }, 500);
})();