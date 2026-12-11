import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api';

let cachedReference = null;
let inflightRequest = null;

export function useReferenceData() {
  const [data, setData] = useState(() => cachedReference || { crops: [], markets: [] });
  const [loading, setLoading] = useState(!cachedReference);

  useEffect(() => {
    if (cachedReference) return undefined;
    let active = true;

    if (!inflightRequest) {
      inflightRequest = apiRequest('/reference')
        .then((res) => {
          const next = {
            crops: Array.isArray(res?.crops) ? res.crops : [],
            markets: Array.isArray(res?.markets) ? res.markets : [],
          };
          cachedReference = next;
          return next;
        })
        .catch(() => ({ crops: [], markets: [] }))
        .finally(() => {
          inflightRequest = null;
        });
    }

    inflightRequest.then((res) => {
      if (active) {
        setData(res);
        setLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  return { crops: data.crops, markets: data.markets, loading };
}
