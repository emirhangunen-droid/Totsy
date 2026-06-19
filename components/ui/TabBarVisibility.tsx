import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { Animated } from "react-native";
import type { NativeSyntheticEvent, NativeScrollEvent } from "react-native";

type TabBarVisibilityContextValue = {
  visible: boolean;
  animatedValue: Animated.Value;
  setVisible: (visible: boolean) => void;
};

const TabBarVisibilityContext = createContext<TabBarVisibilityContextValue | null>(null);
const fallbackTabBarVisibility: TabBarVisibilityContextValue = {
  visible: true,
  animatedValue: new Animated.Value(1),
  setVisible: () => {},
};

export function TabBarVisibilityProvider({ children }: { children: React.ReactNode }) {
  const [visible, setVisibleState] = useState(true);
  const animatedValue = useRef(new Animated.Value(1)).current;

  const setVisible = useCallback(
    (nextVisible: boolean) => {
      setVisibleState((current) => {
        if (current === nextVisible) return current;

        Animated.timing(animatedValue, {
          toValue: nextVisible ? 1 : 0,
          duration: nextVisible ? 220 : 180,
          useNativeDriver: true,
        }).start();

        return nextVisible;
      });
    },
    [animatedValue]
  );

  const value = useMemo(
    () => ({
      visible,
      animatedValue,
      setVisible,
    }),
    [animatedValue, setVisible, visible]
  );

  return <TabBarVisibilityContext.Provider value={value}>{children}</TabBarVisibilityContext.Provider>;
}

export function useTabBarVisibility() {
  const context = useContext(TabBarVisibilityContext);
  return context ?? fallbackTabBarVisibility;
}

export function useTabBarScrollHandler() {
  const { setVisible } = useTabBarVisibility();
  const lastOffsetRef = useRef(0);

  return useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = event.nativeEvent.contentOffset.y;
      const delta = y - lastOffsetRef.current;

      if (y <= 12) {
        setVisible(true);
        lastOffsetRef.current = y;
        return;
      }

      if (Math.abs(delta) < 8) return;

      if (delta > 0) {
        setVisible(false);
      } else {
        setVisible(true);
      }

      lastOffsetRef.current = y;
    },
    [setVisible]
  );
}
