# GeoFS Flight Helper

A Tampermonkey userscript for GeoFS browser flight simulator that helps with approach, takeoff, and cruise speed tracking with wind adjustment.

## Features

- **3 Flight Modes**: Takeoff, Approach, and Cruise
- **35+ Aircraft**: Including Cessna, Piper, Beechcraft, fighters, and airliners
- **Wind Adjustment**: Automatically adjusts ideal speed based on headwind/tailwind component
- **Draggable UI**: Move the panel anywhere on screen
- **Real-time Speed**: Uses GeoFS API for accurate speed/altitude data

## Installation

1. Install [Tampermonkey](https://tampermonkey.net/) browser extension
2. copy the code from `geofs-flight-helper.user.js` and create a new script in Tampermonkey
3. Dont forget to save!

## Usage

- **TAKEOFF mode**: Shows rotate speed and climb status
- **APPROACH mode**: Shows ideal approach speed and landing guidance  
- **CRUISE mode**: Shows cruise speed and altitude guidance
- Select your aircraft from the dropdown to get accurate speed recommendations
- Wind is automatically detected and adjusts ideal speed
- ONLY WORKS GOOD WHEN ENVIORMENT IS IN MANUEL CONTROL!!!!!

## Aircraft Data

| Aircraft | Approach (kts) | Takeoff (kts) | Cruise (kts) | Cruise Alt (ft) |
|----------|---------------|---------------|--------------|-----------------|
| Boeing 777 | 160 | 150 | 560 | 38,000 |
| Boeing 787 | 155 | 145 | 570 | 40,000 |
| Airbus A380 | 160 | 150 | 560 | 36,000 |
| F-16 | 150 | 140 | 450 | 40,000 |
| Cessna 172 | 65 | 55 | 110 | 8,000 |

## Technical Notes

- Uses `geofs.animation.values.kias` for accurate airspeed
- Wind adjustment: 100% for takeoff/approach, 30% for cruise
- Opens browser console (F12) for debugging wind detection

## License

MIT
