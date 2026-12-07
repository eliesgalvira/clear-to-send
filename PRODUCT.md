# Product

## Name

Clear to Send. Repo `clear-to-send`, code `ClearToSend`.

Slogan: _Hold the burst. Share the channel._

## What it is

An interactive companion for Anàlisi i Avaluació de Xarxes (AAX, UPC ETSETB 230066): birth-death queues, loss systems, flow splitting in networks and random multiple access. It is the fourth book of a series with Worlds Through Noise (PSAVC), Bound to Radiate (RP) and Bits That Survive (TD).

## Reader

A student who can follow the algebra but wants to see what a queue does before the final asks for a number. The final is twenty multiple-choice questions, and most of them hinge on one of a handful of distinctions this site draws on screen: offered against carried traffic, waiting against waiting in the queue, Erlang B against Erlang C, the atom of $T_w$ at zero, residual capacity in a bifurcation.

## How a page teaches

1. The figure comes first and the reader moves something in it.
2. The prose starts from what is on screen, uses the words printed in the figure, and names the course term once the idea is visible.
3. The equation comes after, and reads as a description of what the reader just did.
4. Every number on screen is computed by the engine in `src/domain`, which is tested against answers from real AAX exams and labs.
5. A worked exam question closes the page, with the figure driven by each step.

## Routes

- `/` Why a queue forms below capacity: D/D/1 against M/M/1 at the same load.
- `/queues` Tema 2: one birth-death chain for M/M/1, M/M/m, M/M/1/K, M/M/m/m and M/M/m/K.
- `/networks` Tema 3: optimal bifurcation over two links with background traffic.
- `/access` Tema 4: Aloha and CSMA throughput.

## Out of scope

- Concept pages without a figure to move.
- Numbers that the engine did not compute.
- Third-party chart libraries.
- Prose that leaves the reader waiting for a reveal.
