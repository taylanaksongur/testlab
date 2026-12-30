# Vibration Analysis v6.7

[Türkçe](README.md)

Opens Simcenter Testlab `.ldsf` vibration records in the browser. No installation or internet needed; the data stays on your computer.

## Use

1. Download `ldsf-goruntuleyici.html` (**Download raw file**) and open it in Chrome or Edge.
2. Press **EN** at the upper right.
3. Press **Open LDSF**, tick channels on the left, and drag a range on the time chart.
4. Pick an analysis from the left menu.

The **Test data (TXT, TDMS)** button at the top opens the second section: it plots and compares tab-separated test exports and NI TDMS files (speed, temperature, pressure, time). Channels whose thermocouple, RTD, strain or thermistor scale was saved raw are skipped and named.

## v6.7

- "Find anomalies": choose which parameters to scan (search, bulk selection, only those in charts)

## v6.6

- Test data tab, "Find anomalies": lists sensors that changed while the speed did not, and when
- Response time, delay and slow settling are computed per sensor, so normal settling is not flagged
- Tested on synthetic data only

## v6.5

- Fixed: in English mode the engine configuration could not be saved ("Configuration format not recognised")

## v6.4

- Built-in user guide ("User guide" in the top bar; TR/EN, search, print/PDF)

## v6.3

- Opens CSV/text, WAV, UFF/UNV 58 and 58b, MAT v5/v7, JSON (HDF5, MAT v7.3 and v4 are not read)
- Plot editor, JSON project save (no raw data), SVG/PNG/HTML/print report (vibration section only)
- mm/s in cockpit, statistics table, order tracking, tach sync, Bode/Polar and envelope (from acceleration only)
- Comparison analyses run in the background and can be cancelled
- Fixed v6.2 bugs: blank Band RMS chart; the previous tab's plot stayed after a failed analysis
- Not validated on real engine data or against Testlab/MATLAB

## v6.2

- Engine configuration (shafts, gears, bearings, stages) and characteristic frequency lines, saved as JSON
- Full spectrum, orbit, shaft centerline, Bode, Nyquist, order map, critical-speed candidates
- Two-record difference: FFT, PSD, Campbell, waterfall
- Modal: FRF, FDD/EFDD, SSI, damping, MAC, ODS
- Rainflow, S-N/Miner, FDS, DEL
- Fixed a v6.1 bug: "analysis failed… null" after a short zoom
- Checked on synthetic data only; not validated on real engine data or against Testlab

## v6.1

- **Vibration section, 12 new tabs:** filters, window/ASD, moving statistics, histogram/box, rate of change, correlation, octave, cepstrum, spectral kurtosis/kurtogram, CWT, DWT, TSA.
- **Comparison:** automatic time shift, spectrum difference, IQR/SPC/EWMA/CUSUM, change points, Mahalanobis and PCA, correlation and Granger, data quality, user rules.
- **Performance section (new):** power, corrected speed and flow, pressure ratio, efficiency, SFC/TSFC, EGT, compressor map, uncertainty, math channels. Nothing is calculated until the unit, absolute/gauge and total/static are set.
- **The z-score gives false alarms with few references:** with 3 references a healthy test crosses the limit at any one point with 12% probability. The program states this above the results.
- Checked only with synthetic data, not with real engine data or Testlab results.

## v6.0

- **Overall tab:** all frequencies against vibration velocity (mm/s), peak hold or RMS average over the selected time.
- **mm/s** added to the time chart, Peak / EO, Trend / Cut, test compare and limit profile.
- **Comparison tab:** healthy reference against an investigated test (TXT, TDMS). No diagnosis.
- Checked only with synthetic data and a small sample LDSF, not with real engine data. Most of the V6 specification is not implemented yet: `docs/V6-gereksinim-tablosu.md` (Turkish).

## Speed from test data

If NG or NP is missing in the vibration file, open **Analysis settings → Take speed from test data**. The speed present in both records gives the time difference, and the missing speed is added as a `(test)` channel. No channel is added if the records do not match or the speed is too constant to align.

## Limits

- A progress bar at the bottom of the screen shows what is being loaded (v5.7).
- Pan on all charts: turn on **✋ Pan** and drag with the left button, or drag with the middle button / Shift + drag. Zoom was added to the speed / time chart (v5.7).
- This is not official Siemens software. Compare one channel with a Testlab result before critical decisions.
- Speed extracted from vibration is an estimate, not a measurement.
- Technical terms (Campbell, FFT, PSD, EO, RMS) are the same in both languages. Channel names stay as they are in the file.

## Build

`ldsf-goruntuleyici.html` is generated. Edit `kaynak/titresim.html`, `kaynak/moduller/`, `test-data-grafik.html`, `karsilastirma.html`, `performans.html` or the dictionaries `kaynak/dil*.json`, then run `python3 birlestir.py` (needs Node.js).
