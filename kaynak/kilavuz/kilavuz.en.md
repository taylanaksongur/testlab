## Quick start {#hizli}
The program is a single HTML file and works without an internet connection. The data you open does not leave your computer. There are four sections (tabs) at the top: [[Vibration (LDSF)]], [[Test data (TXT, TDMS)]], [[Comparison]] and [[Performance]]. Switch the language with the [[TR]] / [[EN]] buttons at the top right.

Shortest route for vibration work:
1. Choose your file with [[＋ Open data file]] (or drag and drop it). [[Demo test]] opens a synthetic record to try things out.
2. Tick the channels to examine in the [[Channels]] list on the left (at most 8 at a time).
3. Drag on the [[Time history · time range selection]] panel to select the analysis range.
4. Pick an analysis from the menu on the left (for example [[FFT]] or [[Campbell]]).
5. Change settings under [[Analysis settings]]; read the result together with the note under the plot.

All results are **for review**. Do not use them alone, without verification, for an engine acceptance or airworthiness decision. Read [What has not been validated](#dogrulanmadi) first.

## Opening files {#dosya}
### Formats the Vibration tab reads {#bicimler}
| Format | Extension | What is read, what to watch |
| LDSF (LMS Data Streaming Format) | .ldsf, .lsdf | Time channels. Header and byte order must be recognised. Tried only on small sample files. |
| Small file | .aksi | A cut saved by this program. |
| Text | .csv, .tsv, .txt, .dat, .asc | Column time data. |
| WAV | .wav | PCM 8/16/24/32 bit and 32/64 bit float. No physical unit; unit and scale are asked. |
| Universal File | .uff, .unv | Only dataset 58 and 58b time records. |
| MATLAB | .mat | v5, v6, v7: real numeric arrays and single structs. |
| JSON | .json | Structure below. |

TDMS files do not open in the Vibration tab; use [[Test data (TXT, TDMS)]].

Text file rules: UTF-8 or Windows-1254 encoding (UTF-16 is refused). Delimiter tab, semicolon, comma or space. Decimal point or comma, but not both; no thousands separator. One header line and an optional [unit] line; the unit may also be written as "name [unit]". Lines starting with # are comments. Sampling must be constant. If a time column is named time, zaman, süre, sure, duration or t with unit s, ms, µs, min or h, the sample rate is taken from it; a warning is written when the step varies by more than 5%.

JSON structure: `{"sampleRate": 10000, "channels": [{"name": "A1", "unit": "g", "data": [..]}]}` (sampleRate and t0 may be given per channel), or a "time" array, or a flat object of arrays.

UFF: frequency and complex records are skipped with a reason, other datasets are not read, unit factors of dataset 164 are not applied, unevenly spaced 58b is refused.

MAT: v7.3 (HDF5) is refused (re-save in MATLAB with `save('file.mat','-v7')`), v4 is not recognised; complex, logical, cell, sparse and table variables are skipped. For matrices you choose column or row per channel; at most 256 channels.

### Missing information window {#eksik}
If the file has no sample rate, time column or unit, a window headed «missing information» opens. Enter the values and press [[Open]], or [[Cancel]]. The program does not guess units. Units recognised as acceleration are g, m/s² and mm/s² (capital G is not); a channel with unit rpm is treated as a speed channel. Channels containing NaN or empty samples are not opened. Skipped items and warnings are listed under [[Reading notes]]; read them before using the channels.

### Limits {#sinirlar}
- HDF5, MAT v7.3, MAT v4 and RF64/BW64 WAV are not supported. Unevenly sampled data is not accepted.
- Formats other than LDSF: at most 512 MB (JSON 256 MB); at most 134 million values in a text file.
- The newer analyses (menu groups 05 and up) work with at most 4,194,304 samples; some set a lower limit.
- Very long channels (over 4 million samples) are drawn as an envelope in the overview; a large file starts with a partial selection.
- The LDSF header is scanned from the start and the end of the file. If channels are missing, use [[Scan whole file and reopen]] in [[File report]].

## Vibration tab: screen {#titresim}
### Top buttons and views {#ust}
- [[◉ Overview]]: engine sensor map, speed/time, Campbell and gauges together. [[Focus view]] enlarges only the selected analysis; the same button, then labelled [[Cockpit view]], goes back.
- [[Save small file]]: saves only the channels and time range you choose; sample values are unchanged. Write it with [[Save]].
- [[File report]]: a list of every channel in the file.
- [[Summary CSV]]: RMS, peak, peak-to-peak, crest and mean of the open channels. Empty until the analysis has finished.
- [[Report / PDF]]: opens the browser print window.

### Channels and time range {#kanallar}
The [[Channels]] list has a search box. Dragging on the time plot selects the **analysis range**. [[Zoom to selection]], [[Full record]] and the Start/End boxes do the same job. [[Acceleration unit]] changes the display unit. [[Time CSV]] and [[Time PNG]] export the time plot. In the statistics, RMS, peak and crest are computed with the mean removed.

### Engine sensor map and speed {#harita}
On the [[Engine sensor map]], [[＋ Add sensor]] defines sensor position and direction (turbofan, turboshaft or your own picture). [[Speed channels]] sets which channel is N1/N2. Without a speed channel there are three ways under [[Analysis settings]]:
- [[Enter N1 / N2 speed by hand]]: a single rpm value or "seconds ; rpm" lines; [[Apply speeds]].
- [[Take speed from test data]]: [[Open test file]], choose the speed columns and the matching channel, then [[Match and take]]. If no match is found, type the start offset and press [[Take with this offset]].
- [[Extract speed from vibration]]: [[Extract speed]] **estimates** speed from the vibration; it is not a measurement, check it on the plot.

### Analysis settings {#ayarlar}
A larger FFT block gives finer frequency lines and less time detail. Automatic overlap is 50% for spectra and 75% for maps; the spectrum window is Hann. In [[Statistics and gauges]] the gauges can show the channel unit or mm/s velocity. Velocity in mm/s is obtained only by integrating an acceleration channel, discarding everything below the lower frequency you set. On maps, [[Sharpen region]] recomputes the zoomed region more finely.

### Engine lines {#cizgiler}
In the [[Engine configuration]] window enter shafts (speed source, ratio, keyphasor), blade stages, gears and bearings from the engine documentation; the program assumes no numbers. Buttons: [[＋ Add row]], [[Save JSON]], [[Load JSON]], [[Apply]]. With [[Engine lines]] on, the calculated frequencies are drawn on the plots. These are **expected** frequencies, not measurements or a diagnosis.

## Vibration tab: analysis menu {#menu}
Each heading is the name of a menu button. Analyses work on the selected time range and the selected channel(s).

### 01 · SPECTRAL {#g1}
#### [[FFT]] {#m-amp}
**What it does:** amplitude spectrum of the open channels (Hann, block average). **Needs:** at least one vibration channel. **Reading:** read peak frequencies and amplitudes; amplitude can be 0-peak, RMS or peak-to-peak. **Limit:** resolution depends on the FFT block; two close frequencies may look like one peak.
#### [[PSD]] {#m-psd}
**What it does:** power spectral density (unit²/Hz). **Needs:** a vibration channel. **Reading:** for comparing broadband vibration; little affected by block length. **Limit:** the amplitude of a single sine cannot be read directly.
#### [[Band RMS]] {#m-band}
**What it does:** RMS between a lower and upper frequency (Welch, DC excluded). **Needs:** band limits; quantity is sensor unit, velocity mm/s or displacement µm. Optional reference limit. **Limit:** velocity and displacement only from an acceleration channel with a positive lower frequency.
#### [[Peak / EO]] {#m-peak}
**What it does:** lists the 15 largest peaks and compares them with 0.5X, 1X, 2X, 3X and blade-pass frequencies of the N1/N2 speeds you enter. **Needs:** N1/N2 rpm and blade count (change the starting values in the boxes to your engine). **Limit:** a frequency match is not a fault diagnosis.
#### [[Trend / Cut]] {#m-cut}
**What it does:** RMS of the chosen band against time. **Needs:** channel, band limits, optional limit. **Limit:** at most 800 blocks are shown; short events are spread within a block.

### 02 · ROTORDYNAMICS {#g2}
#### [[Campbell]] {#m-spec}
**What it does:** colour map of frequency (or EO) against speed (or time). **Needs:** vibration channel; a speed channel or hand-entered speed for the speed axis. **Reading:** slanted lines are speed-proportional (order) sources, horizontal lines are fixed frequencies. It offers [[New window]], [[PNG]] and CSV export. **Limit:** colour scale and dB range can hide weak components.
#### [[Waterfall]] {#m-wf}
**What it does:** stacks spectra along speed or time. **Needs:** as for Campbell. **Limit:** front traces can hide rear ones.
#### [[EO cut]] {#m-ord}
**What it does:** amplitude of chosen engine orders against speed. **Needs:** speed channel or fixed speed, EO list, EO bandwidth. **Limit:** if the speed is wrong, so is the order.
#### [[Overall level]] {#m-lvl}
**What it does:** either a velocity spectrum (mm/s) against frequency or overall RMS against speed/time. **Needs:** for velocity, an acceleration channel and a lower frequency. **Limit:** the lower frequency changes the result.
#### [[Order tracking]] {#m-ang}
**What it does:** angular resampling from a speed channel and order amplitudes. **Needs:** speed reference (fixed N1 or a speed channel), samples per revolution and revolutions per block. **Limit:** at most 2,000,000 samples; there is no absolute tach phase.
#### [[Tach synchronous]] {#m-sync}
**What it does:** order amplitude and phase synchronous with keyphasor pulses. **Needs:** keyphasor channel, rising threshold and hysteresis; one pulse per revolution is assumed. **Limit:** at most 2,000,000 samples; keyphasor delay is not corrected, verify phase before using it.
#### [[Bode / Polar]] {#m-bode}
**What it does:** amplitude against speed, phase against speed, or a polar view for the chosen EO. **Needs:** the same inputs as the previous item. **Limit:** phase depends on the keyphasor.
#### [[XY / Orbit]] {#m-orbit}
**What it does:** reference X against response Y. **Needs:** two different channels with the same unit, number of revolutions to show. **Limit:** with acceleration channels the figure is a Lissajous curve, not a shaft orbit.

### 03 · DIAGNOSTICS {#g3}
#### [[Envelope]] {#m-env}
**What it does:** filters the chosen band and shows the spectrum of its envelope (for repeating impact-type faults). **Needs:** band lower/upper frequency (below Nyquist). **Limit:** at most 131,072 samples from the middle of the selection; with the wrong band the impacts do not show.
#### [[Bearing]] {#m-bearing}
**What it does:** marks FTF, BPFO, BPFI and BSF on the envelope spectrum. **Needs:** shaft rpm, element count and diameter, pitch diameter, contact angle, slip allowance; band. The starting values are examples, take yours from the bearing catalogue. **Limit:** a line on a peak does not prove a defect; see the on-screen note about BSF.
#### [[SRS]] {#m-srs}
**What it does:** shock response spectrum (Newmark, chosen damping). **Needs:** calibrated acceleration channel, frequency range, damping, points per octave. **Limit:** at most 250,000 samples and 240 frequency points; the upper frequency cannot exceed 1/20 of the sample rate; DC is not removed.
#### [[Cross / Phase]] {#m-cross}
**What it does:** coherence, phase, H1 or cross PSD between two channels. **Needs:** same sample rate and time base, at least 3 FFT blocks. **Reading:** where coherence is low, phase and H1 are unreliable.
#### [[Modal screening]] {#m-modal}
**What it does:** H1 against a force reference, with half-power peak frequency and damping. **Needs:** a force channel with unit N, minimum coherence. **Limit:** not a full modal analysis; close modes are not separated.

### 04 · REVIEW {#g4}
#### [[Test comparison]] {#m-compare}
**What it does:** compares the open record with a reference record as FFT or PSD. **Needs:** [[Open reference LDSF]] or [[Demo reference]], reference channel and reference start. **Limit:** the program does not check that the two tests ran at equivalent conditions.
#### [[Limit profile]] {#m-limits}
**What it does:** compares RMS per channel and band with your limits. **Needs:** lines in the form "channel name; lower Hz; upper Hz; RMS limit; unit". [[Demo rule]], [[Download profile JSON]], [[Open profile JSON]], [[Apply profile]]. Writing mm/s for an acceleration channel compares velocity RMS. **Limit:** the limits are yours; the program gives no acceptance decision.

### 05 · FILTER AND WINDOW {#g5}
#### [[Filters]] {#m-mfiltre}
**What it does:** Butterworth, FIR, notch, moving average, median and Savitzky-Golay; before/after and filter response. **Needs:** channel, filter type, cut-off frequencies or window. **Limit:** the filtered signal is not passed to other analyses; the median filter is non-linear, so it has no response plot.
#### [[Window / ASD]] {#m-mpencere}
**What it does:** amplitude spectrum, PSD or ASD with the window you choose. **Reading:** the window choice applies only to this analysis; other spectra use Hann.

### 06 · STATISTICS {#g6}
#### [[Moving statistics]] {#m-mhareket}
**What it does:** RMS, mean, peak, crest, kurtosis and more in a sliding window. **Needs:** window length (at least 8 samples). **Limit:** at most 20,000 windows; some measures are undefined for a constant or zero window.
#### [[Histogram / box]] {#m-mdagilim}
**What it does:** amplitude distribution, or a box plot of the selected channels. **Limit:** box plot channels must share a unit; 2,097,152 samples at most.
#### [[Rate of change]] {#m-mturev}
**What it does:** time derivative of the signal. **Needs:** channel; central difference or Savitzky-Golay. **Limit:** differentiation amplifies noise.
#### [[Correlation]] {#m-mkorel}
**What it does:** autocorrelation, or cross-correlation of two channels. **Needs:** same sample rate and time axis. **Limit:** 2,097,152 samples at most.

### 07 · ADVANCED FREQUENCY {#g7}
#### [[Octave bands]] {#m-moktav}
**What it does:** 1/1 to 1/12 octave band RMS (RMS or dB, dB reference 1 channel unit). **Limit:** a band must be at least 3 FFT lines wide; use a large block for low bands.
#### [[Cepstrum]] {#m-mcepstrum}
**What it does:** shows evenly spaced spectral structures (sidebands, harmonic families) on a quefrency axis. **Needs:** channel, quefrency range.
#### [[Spectral kurtosis]] {#m-msk}
**What it does:** shows which band holds impulsive content (spectral kurtosis or kurtogram). **Reading:** helps to choose the envelope band. **Limit:** one large spike can steer the result.

### 08 · TIME-FREQUENCY AND SPEED {#g8}
#### [[CWT (Morlet)]] {#m-mcwt}
**What it does:** time-frequency amplitude map with cone of influence. **Needs:** channel, frequency range, number of scales. **Limit:** 64 to 262,144 samples; values in the darkened edge region (cone of influence) are unreliable.
#### [[DWT]] {#m-mdwt}
**What it does:** approximation and detail components with Haar, db2 or db4. **Needs:** wavelet, level (1–8). **Limit:** at most 1,048,576 samples.
#### [[TSA / residual]] {#m-mtsa}
**What it does:** time synchronous average over revolutions and the residual signal (gear and blade periodicity). **Needs:** tach channel (at least 11 rising edges), speed channel or fixed speed. **Limit:** components not synchronous with rotation average out.

### 09 · MODAL AND STRUCTURAL DYNAMICS {#g9}
#### [[FRF (H1/H2/Hv)]] {#m-mfrf}
**What it does:** receptance, mobility or accelerance and coherence against measured force. **Needs:** a force channel with unit N or kN and at least 4 blocks. **Limit:** there is no exponential or force window; judge impact-test results accordingly.
#### [[Cross PSD and coherence]] {#m-mcsd}
**What it does:** cross power density, phase and coherence of two simultaneous channels. **Needs:** two channels and enough blocks.
#### [[Modal peak table]] {#m-mtepe}
**What it does:** peak frequency, half-power damping, coherence and a validity mark. **Reading:** validity needs an isolated peak, enough bandwidth compared with the line spacing, damping below 10% and coherence above the limit. **Limit:** reading from PSD needs at least 8 blocks.
#### [[Damping decay]] {#m-msonum}
**What it does:** damping by logarithmic decrement from free vibration after an impact. **Needs:** a decay range with at least 5 full periods. **Limit:** unreliable if the fit quality (R²) is below 0.95.
#### [[FDD / EFDD]] {#m-mfdd}
**What it does:** modal frequency, shape and damping from responses only. **Needs:** at least 2 and at most 12 response channels of the same unit; at least 20 blocks. **Limit:** assumes excitation close to white noise; rotating harmonics can look like modes.
#### [[SSI stabilisation diagram]] {#m-mssi}
**What it does:** poles against model order with SSI-COV. **Needs:** response channels of the same unit, order 4–80. **Reading:** poles that stay put across orders are candidates. **Limit:** not every stable-looking pole is a physical mode.
#### [[MAC]] {#m-mmac}
**What it does:** similarity of mode shapes (0–1). **Needs:** at least 3 channels at the same sensor points. **Limit:** with few sensors different modes can look alike.
#### [[ODS (operating deflection shape)]] {#m-mods}
**What it does:** motion of the sensor points from amplitude and phase at one frequency, animated. **Needs:** at least two measurement directions placed with [[＋ Add sensor]] and a phase reference; "Invert" boxes for polarity. **Limit:** not a natural mode; nothing is interpolated between points; 2D schematic.

### 10 · ENGINE AND ROTOR {#g10}
#### [[Characteristic frequencies]] {#m-motorfrek}
**What it does:** shaft, blade, gear and bearing frequencies from the engine configuration. **Needs:** a speed source for the shafts in the configuration. **Limit:** expected frequencies, not measurements.
#### [[Full spectrum]] {#m-fullspec}
**What it does:** forward and backward components from X-Y probes. **Needs:** a probe pair with displacement units (µm, mm, mil) and probe angles. **Limit:** the probe angle can only be ±90°.
#### [[Full spectrum waterfall]] {#m-fullwf}
**What it does:** full spectrum against time or speed. **Needs:** as for the previous item.
#### [[Shaft centerline]] {#m-sclmerkez}
**What it does:** movement of the shaft centre from the probes' DC position. **Needs:** displacement probes and the [[Channels contain DC position (not AC coupled)]] tick. **Limit:** axes are not rotated to gravity.
#### [[Bode (unwrapped phase)]] {#m-bodeac}
**What it does:** keyphasor-referenced order amplitude and unwrapped phase; run-up and run-down separated. **Needs:** keyphasor channel. **Limit:** keyphasor delay is not corrected.
#### [[Nyquist]] {#m-nyquist}
**What it does:** complex-plane trace of the synchronous order response or of FRF H1. **Needs:** keyphasor or force channel; at least 4096 samples.
#### [[Critical speed candidates]] {#m-kritik}
**What it does:** peaks of order amplitude against speed. **Needs:** EO, speed; the speed must vary by more than 5%. **Limit:** results are candidates, not a confirmed critical speed or a diagnosis.
#### [[Orbit (1X / 2X)]] {#m-orbit12}
**What it does:** keyphasor-synchronous raw, 1X and 2X orbit and whirl direction. **Needs:** X-Y displacement probes and a keyphasor. **Limit:** a filtered orbit needs speed variation of at most 5%.
#### [[Order map]] {#m-ordermap}
**What it does:** order amplitude against speed or time. **Needs:** speed reference; highest EO (1–200).
#### [[Run-up / coast-down]] {#m-runcoast}
**What it does:** amplitude of one order against speed, plotted separately for run-up and run-down. **Needs:** channel, speed channel or keyphasor, the speed slope counted as steady. **Limit:** load and temperature may differ between the two phases.

### 11 · DIFFERENCE OF TWO RECORDS {#g11}
Give the second record with [[Open second record]] or [[Demo reference]]; another range of the same file can also be the reference. Channel units must match and the sample-rate ratio must be a power of two; nothing is resampled.
#### [[Difference FFT and peaks]] {#m-farkfft}
**What it does:** difference of amplitude spectra and a peak change table (Δ, Δ % or dB). **Limit:** it is not the spectrum of the difference of the two signals.
#### [[Difference PSD]] {#m-farkpsd}
**What it does:** PSD difference of the two records. **Needs:** a second record and a matching channel.
#### [[Difference Campbell]] {#m-farkcamp}
**What it does:** difference of spectrum maps, colour centred on zero. **Needs:** for a speed axis, a speed channel in both records and a common speed range.
#### [[Difference waterfall]] {#m-farkwf}
**What it does:** difference spectrum traces for speed or time slices. **Needs:** as for the previous item.

### 12 · SHOCK AND FATIGUE {#g12}
A stress or strain channel, or a transfer coefficient, is required. Results are not a part-life statement.
#### [[Rainflow]] {#m-yrf}
**What it does:** ASTM E1049 cycle counting; histogram and mean-range matrix. **Needs:** channel and, if required, a transfer coefficient (MPa per unit) or E (GPa). **Limit:** with 10 samples per cycle amplitude can read up to 5% low.
#### [[S-N and Miner damage]] {#m-ysn}
**What it does:** linear damage accumulation with your S-N curve; mean stress correction (none, Goodman, Gerber, Soderberg, SWT). **Needs:** material parameters. **Limit:** Miner's rule is a linear assumption.
#### [[Fatigue damage spectrum]] {#m-yfds}
**What it does:** damage index spectrum from acceleration with an SDOF model. **Needs:** acceleration channel, MPa/mm coefficient, damping, frequency range. **Limit:** upper frequency at most 1/10 of the sample rate; lower frequency × duration at least 10; at most 1,048,576 samples; it is not part life.
#### [[Damage equivalent load]] {#m-ydel}
**What it does:** constant-amplitude equivalent load range for load blocks (DEL). **Needs:** curve exponent m and reference cycle count.

## Plot controls {#grafik}
- Ctrl + wheel: zoom. Middle button or Shift + drag: pan (or left button while [[✋ Pan]] is on). Drag a box: zoom. Double-click or [[All]]: full range. On the time plot, dragging selects the analysis range.
- [[New window]] moves the plot to its own window; allow pop-ups if the browser blocks it.
- Frequency unit can be Hz, kHz or CPM; cursor, limit boxes and CSV stay in Hz.
- [[⚙ Chart settings]]: theme (dark or light/report), axis limits, line, colour, PNG quality, CSV decimal separator, grid; [[Reset axes]].
- [[↓ Chart CSV]] and [[↓ Export PNG]] export the plot. CSV cannot exceed 1 million rows.

## Plot editor {#duzenle}
[[✎ Edit plot]] changes title, axis names and limits, logarithmic axes (line charts), line width and colour, grid and legend. [[＋ Add note / marker]] adds a vertical line, horizontal line or marker point. [[Apply]] saves, [[Reset this plot]] undoes, [[Cancel]] closes. Settings are stored in the browser per analysis and stay in force for other files. The time plot has no axis limits or logarithmic option.

## Saving and loading a project {#proje}
[[▣ Save / load project]] → [[Save project (JSON)]] or [[Load project]]. Saved: settings, selected channels and time range, engine configuration, sensor layout, plot settings. **Raw data is not saved**: open the same data file before loading a project. If file name, size, date or channels differ you get a warning, but the settings are still applied. A time-varying hand-entered speed table and the reference file are not included, nor are the settings of the other three tabs. A project file is at most 2 MB.

## Exporting reports {#rapor}
[[▤ Export report]]: [[Download HTML report]], [[Print / PDF]], [[PNG report]], [[Analysis plot SVG]], [[Time history SVG]]. Open a file and select a channel first. The report covers the Vibration section only. Check printed output by eye before sending it.

## Test data tab {#testverisi}
For slow test parameters (speed, temperature, pressure…). [[＋ Add file]] (TXT or TDMS, several allowed), drag and drop, or [[Demo]].

**Text file:** first line is the header, delimiter tab, semicolon or comma; unit written as "name [unit]". UTF-16 is not accepted. The time column can be date-time or duration in seconds.

**Use:**
- The X axis is common to all charts; add Y parameters from the list to the selected chart ([[Add listed]], [[Clear]]). At most 12 parameters per chart and 8 charts ([[＋ Chart]], [[✕ Remove chart]]).
- To align tests enter a parameter and threshold and press [[Align]]; [[Reset]] undoes it. A Duration column is required. You can also type a time shift per test.
- [[Calculated channel]]: name, formula (for example {T2}-{T1}), unit, [[Add]].
- Templates: [[Save]], [[Delete]], [[Export]], [[Import]].
- Click sets cursor A, a second click B; the table gives Min, Max, Mean, Std and B−A. Right click: line settings. [[＋ Horizontal line]], [[＋ Vertical line]], [[⧉ New window]].
- [[Reset zoom/cursors]], [[Light theme]], [[PNG]], [[Print/PDF]], [[Table CSV]], [[Data CSV]].

**Limit:** for very long TDMS records the lowest and highest value of each interval are shown.

### Finding anomalies in a single test {#anomali}
**What it does:** finds when a sensor changed although the speed did not. No reference test is needed.

1. Open the test file and press [[Find anomalies]].
2. Check the speed channel (NG for most temperatures and pressures). If ambient temperature, load, bleed or VGV was recorded, select it among the other drivers in [[Settings]].
3. Tick the ones you want in the [[Parameters to scan]] list; all are selected at first. Type “temperature” or “kPa” in the search box and use [[Select shown]] / [[Clear shown]] for bulk selection; [[Only those in charts]] takes the parameters you have plotted.
4. [[Scan]]. Click a row in the table: measured, expected, their difference and the speed are plotted one below the other.

**Late response and settling:** the response time, delay and any slow settling of each sensor are computed from the data separately ([[Sensor response times]]). Normal settling after a speed change is therefore not counted as an anomaly. Changes seen during that time are hidden; [[Also show changes while the speed is changing]] shows them, with low confidence.

**Reading:** “only this one” means it is the only channel that changed: check the sensor and its cable first. If several channels changed at the same time, a change in the engine or test conditions is more likely. Distinctness is a ratio to noise, not a probability.

**Limits:** a deviation present from the start of the test, a very slow drift and events shorter than one bin can be missed. For gradual changes the start time is approximate. If the fault also changed the speed, the event may stay in the hidden list. Drivers that are not selected (ambient, bleed, load) look like deviations. Tested on synthetic data only.

## Comparison tab {#karsilastirma}
Compares one investigated test with healthy reference tests. It opens TXT and TDMS only (not LDSF).

1. [[＋ Add healthy reference]] and [[＋ Add investigated file]].
2. [[Common axis]]: time or operating point (speed). On the time axis, [[Find by cross-correlation]] finds the shift.
3. [[Deviation criterion]]: z-score, robust z (median/MAD), absolute or percentage tolerance band; threshold and minimum duration.
4. [[Compare]].

In the [[Channel matching]] table match channels with different names or units by hand ([[Tick all]], [[Untick all]], [[Matching CSV]]).

Result pages: [[Comparison]] (charts; [[PNG (charts)]], [[Grid data CSV]]), [[Map and events]] (deviation map, persistent deviation events, observation rules you define), [[Statistics]], [[Anomaly]] (the deviation score is **not** a fault probability), [[Multivariate]] (Mahalanobis, PCA), [[Relationships]] (correlation does not show causation), [[Spectrum]], [[Data quality]], [[Raw signal]].

**Limits:** z-score needs at least 3 references and with few references the false alarm probability is high (read the on-screen note). If the reference scatter is zero no deviation is computed for that channel. A TDMS channel may hold at most 4 million samples. CSV output uses a decimal comma. The program gives no fault cause or pass/fail decision.

## Performance tab {#performans}
Computes power, corrected speed and flow, pressure ratio, efficiency and similar quantities from measured station values.

1. [[＋ Open test file]] (TXT or TDMS).
2. Set [[Reference conditions]] and [[Calculation settings]] (γ, SFC power source, coverage factor) for your engine definition.
3. [[Channel mapping]]: a channel and unit for each quantity; choose absolute/gauge for pressure and total/static for stations. The program does not guess units.
4. [[Calculate]], then [[CSV (results)]].

Under each result the formula, inputs, assumptions and uncertainty are written. If the uncertainty fields are empty, no uncertainty is computed. Correlated inputs are defined with [[Add correlated input pair]]. The [[EGT and thermocouples]] distribution, [[Compressor map]] (file header type;nc_rpm;wc_kg_s;pr;eta_pct) and [[Math channel editor]] ([[Calculate channel]]) are here too.

**Limits:** γ and cp are constants you enter. Without a map file no surge or choke line is drawn. A non-physical result is flagged, not clipped.

## Common error messages {#hatalar}
| Message | What to do |
| «This file has no LDSF header.» | The file is not LDSF, or not one of the supported extensions. Check the format. |
| «No readable time channel found.» | The file holds no time data. Export it again from the source. |
| «the file is incomplete» | The copy may have stopped half way; get the file again. |
| «The file could not be read. It may have been moved or changed, or access may be blocked.» | Choose the file again. |
| «Out of memory.» | Close other tabs; try a shorter cut or fewer channels. |
| «TDMS files are opened in the "Test data" tab.» | Open the TDMS file in the Test data tab. |
| «The file is UTF-16 encoded.» | Save it as UTF-8 and open again. |
| «At most 8 channels can be shown at once.» | Untick a channel. |
| «the selection contains invalid (non-finite) samples» | Move the range off the bad samples. |
| «Narrow the range» | The sample limit of the analysis is exceeded; select a shorter range. |
| «Sampling rates must match» | Choose channels with the same rate; nothing is resampled. |
| «is not an acceleration channel» | Velocity is computed only from acceleration units (g, m/s², mm/s²). |
| «The RPM channel does not fully cover the selected range.» | Bring the range inside the speed data. |
| «The analysis must finish first.» | Wait for the calculation, then export. |
| «The browser blocked the new window» | Allow pop-ups in the browser. |
| «This file is not a vibration project or was saved by a newer version.» | Choose a project JSON saved by the program. |
| «No data rows found in the file.» | Make sure there is data under the header line. |

## What has not been validated {#dogrulanmadi}
- **No validation with real engine records has been done.** No result from a real engine record has been compared with Testlab, MATLAB or SciPy. No row in the requirements table is marked as verified against reference data.
- Analyses added later were tested only with synthetic data; the LDSF reader was tried only on small sample files.
- Print and PDF output has not been inspected by eye.
- Before relying on a result, process a record you know in a tool you trust with the same settings and compare.
