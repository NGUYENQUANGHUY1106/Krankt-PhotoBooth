import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

export function useReducedMotion() {
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    let active = true;
    let receivedChange = false;
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (value) => {
      receivedChange = true;
      setReduced(value);
    });
    void AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (active && !receivedChange) setReduced(value);
    }).catch(() => {
      // Keep motion disabled if the platform cannot resolve the preference.
    });
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);
  return reduced;
}
