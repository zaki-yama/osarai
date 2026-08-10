interface SrsInput {
	interval_days: number;
	ease: number;
	streak: number;
}

export interface SrsState {
	intervalDays: number;
	ease: number;
	streak: number;
	/** Days until the next review. 0 keeps the card in today's queue. */
	dueInDays: number;
}

/**
 * Simplified binary SM-2: the LLM judge only yields correct/incorrect.
 * Incorrect answers stay in today's queue so they can be retried
 * within the same session; the interval restarts at 1 day.
 */
export function nextSrsState(s: SrsInput, correct: boolean): SrsState {
	if (!correct) {
		return {
			intervalDays: 1,
			ease: Math.max(1.3, Math.round((s.ease - 0.2) * 100) / 100),
			streak: 0,
			dueInDays: 0,
		};
	}
	const intervalDays =
		s.streak === 0 ? 1 : Math.round(s.interval_days * s.ease * 10) / 10;
	return {
		intervalDays,
		ease: s.ease,
		streak: s.streak + 1,
		dueInDays: intervalDays,
	};
}

/** Fisher-Yates shuffle. Does not mutate the input array. */
export function shuffle<T>(items: T[]): T[] {
	const result = [...items];
	for (let i = result.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[result[i], result[j]] = [result[j], result[i]];
	}
	return result;
}

/**
 * Weighted sampling without replacement (Efraimidis-Spirakis A-ES algorithm):
 * each item gets a random key raised to 1/weight, and the top n keys win.
 * Higher-weight items are more likely to be picked, but low-weight items can
 * still win, so nothing is starved forever.
 */
export function weightedSample<T>(
	items: T[],
	weight: (item: T) => number,
	n: number,
): T[] {
	return items
		.map((item) => ({ item, key: Math.random() ** (1 / weight(item)) }))
		.sort((a, b) => b.key - a.key)
		.slice(0, n)
		.map((entry) => entry.item);
}
