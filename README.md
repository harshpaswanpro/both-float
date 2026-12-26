# Both float

> **How do you save recycled plastic that has the wrong caps in it?** Testing, mixing and hand-picking only five sacks lifts good lots from 56% to 96%.

HDPE bottles often have a cap made of another plastic, PP. A wash tank separates plastics by letting some sink, but both of these float. The cap pieces stay in, end up in the recycled granules and weaken them. This project simulates one plant and four ways to group incoming bags, so that more granule lots stay within the buyer's limit.

**[Open the plant](https://harshpaswanpro.github.io/both-float/)**

![A bright brick mill with hanging sacks of plastic flakes above a wash tank](assets/mill.jpg)

**Mix two lots yourself.** Ten sacks hang above the wash tank, each with a quick test result that may be a little wrong. Choose five for the first lot, clean one sack by hand, then see what the laboratory finds. After that, compare four ways to group 40 sacks a day.

![Choosing sacks for two lots](assets/play.jpg)
![Eight silos of recycled plastic, one of them over the limit](assets/compare.jpg)

## What it found

40 bags a day go into 8 lots. The buyer accepts up to 5% PP in a lot. Average of 200 simulated days:

| How bags are grouped | Lots within the limit |
|---|---|
| In order of arrival | 56% |
| Mixed by what each supplier usually sends | 63% |
| Test each bag, then mix | 85% |
| Test, mix, and pick caps from the 5 worst bags | 96% |

- **Mixing removes no plastic, but it moves it.** One bad bag among four clean ones still gives a good lot.
- **Supplier history is a weak guide,** because bags from the same supplier differ a lot. Testing the bag itself works much better.
- **A little hand sorting goes far when it is aimed.** Picking caps from 5 bags out of 40 lifts good lots from 85% to 96%.
- **Mixing cannot save a very strict limit.** At 3% PP, even the best plan gets only 43% of lots through, because the day holds too much PP. Then caps have to come off first.

![Share of good lots against the buyer's limit](assets/limits.png)

## How it works

- `src/lots/model.py` makes bags from 14 suppliers. A truck brings 2 to 5 bags from one supplier.
- Each bag gets three quick, noisy readings: infrared, melt flow and a count of coloured cap pieces. A linear regression learned from 300 bags with a laboratory result how to turn them into one estimate. On 300 new bags it was off by 0.6 points of PP on average. Infrared alone was off by 0.8.
- The plan puts the worst bag first, always into the lot with the lowest total so far. If the whole day holds too much PP, it gives up on the fewest lots it can and keeps the rest good.
- `web/` runs the same model in the browser. A test checks that it matches Python.

```
pip install -e ".[dev]"
python -m lots         # writes reports/, assets/limits.png and web/data.json
pytest -q
npm install && npm run build
```

## Limits

Every supplier, bag, reading and limit is made up (`config.yml`). I had no plant data, so the numbers compare ways to group bags and do not forecast results. PP is only one part of quality: colour, smell, melt flow and dirt matter too, and a real plan would have to hold all of them at once. The model also assumes that a handful of flakes represents its bag and that five bags mix fully in the machine. A real trial would start by testing bags for two weeks, to see how much they differ.

That PP contamination is common in recycled polyethylene and changes its mechanical properties is shown, for example, in [this 2021 study](https://doi.org/10.3390/polym13162618).

A practice project by Harsh Paswan. Not connected to any company.

**[See all my projects](https://harshpaswanpro.github.io/)** in one room.
