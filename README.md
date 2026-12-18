# The H0 Advent Calendar

24 proposed solutions of the Hubble tension, one behind each door from 1 to 24 December 2026: the best-fit Δχ² and the
Bayes factor of each against ΛCDM, on the CMB, BAO and supernova data of the H0 World Cup with the SH0ES calibration.
Computed with [CLASS++](https://github.com/AarhusCosmology/CLASSpp_public),
[CLiENT](https://github.com/AarhusCosmology/client-f) and [BEST](https://github.com/AndreasNygaard/best-inference)
by Aarhus Cosmology.

Site: <https://aarhuscosmology.github.io/h0-advent-calendar/>

## How it is made

- The runs, one per model, are generated and queued by `grendel/calendar/` of the private ClientCluster kit
  (`models.py` holds every model's CLASS++ input and priors; `queue.sh` submits them on Grendel).
- `grendel/calendar/collect.py` collects the numbers after the results are synced from Grendel. They and each
  door's words are kept in a private repository, which publishes a door here at 00:00 Copenhagen time on its day.
- `data/doors.json` holds the numbers of the opened doors, `data/stories.json` their words; `index.html` and
  `assets/` are the page.

`#7` opens door 7.
