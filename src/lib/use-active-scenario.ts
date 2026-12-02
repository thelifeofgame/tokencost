'use client';

import { useEffect, useState } from 'react';
import type { SetStateAction } from 'react';
import { ACTIVE_SCENARIO_KEY, decodeScenario, encodeScenario, hasScenarioQuery } from './scenarios';
import type { Scenario } from './scenarios';

export function useActiveScenario(initial: Scenario) {
  const [scenario, setScenario] = useState(initial);
  const [active, setActive] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    let incoming = query;
    if (!hasScenarioQuery(query)) {
      try {
        incoming = new URLSearchParams(sessionStorage.getItem(ACTIVE_SCENARIO_KEY) ?? '');
      } catch {
        // The current page remains usable when storage is blocked.
      }
    }
    if (hasScenarioQuery(incoming)) {
      setScenario(decodeScenario(incoming));
      setActive(true);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!active || !ready) return;
    try {
      sessionStorage.setItem(ACTIVE_SCENARIO_KEY, encodeScenario(scenario));
    } catch {
      // Explicit scenario links still work.
    }
  }, [active, ready, scenario]);

  function updateScenario(update: SetStateAction<Scenario>) {
    setScenario(update);
    setActive(true);
  }

  return { scenario, updateScenario, active, ready };
}
