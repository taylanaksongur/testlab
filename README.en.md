# Vibration Analysis v6.0

[Türkçe](README.md)

Opens Simcenter Testlab `.ldsf` vibration records in the browser. No installation or internet needed; the data stays on your computer.

## Use

1. Download `ldsf-goruntuleyici.html` (**Download raw file**) and open it in Chrome or Edge.
2. Press **EN** at the upper right.
3. Press **Open LDSF**, tick channels on the left, and drag a range on the time chart.
4. Pick an analysis from the left menu.

The **Test data (TXT, TDMS)** button at the top opens the second section: it plots and compares tab-separated test exports and NI TDMS files (speed, temperature, pressure, time). Channels whose thermocouple, RTD, strain or thermistor scale was saved raw are skipped and named.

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

`ldsf-goruntuleyici.html` is generated. Edit `kaynak/titresim.html`, `test-data-grafik.html` or the dictionary `kaynak/dil.json`, then run `python3 birlestir.py` (needs Node.js).
