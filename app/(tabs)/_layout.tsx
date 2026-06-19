import { BottomTabBar } from "@react-navigation/bottom-tabs";
import { Tabs } from "expo-router";
import { CalendarDays, House, QrCode, Tag, User } from "lucide-react-native";
import React from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { TotsyColors } from "../../constants/colors";
import { TabBarVisibilityProvider, useTabBarVisibility } from "../../components/ui/TabBarVisibility";

type TabBarItemProps = {
  focused: boolean;
  color: string;
  label: string;
  icon: React.ReactNode;
  center?: boolean;
};

function TabBarItem({ focused, color, label, icon, center = false }: TabBarItemProps) {
  return (
    <View style={styles.tabItemOuter}>
      <View style={[styles.tabItemInner, focused && styles.tabItemInnerActive, center && styles.tabItemInnerCenter, center && focused && styles.tabItemInnerCenterActive]}>
        <View style={[styles.tabIconWrap, center && styles.tabIconWrapCenter, center && focused && styles.tabIconWrapCenterActive]}>{icon}</View>
        <Text style={[styles.tabLabel, { color: focused ? TotsyColors.primary : color }, center && styles.tabLabelCenter]} numberOfLines={1}>
          {label}
        </Text>
      </View>
    </View>
  );
}

function AnimatedTabBar(props: any) {
  const { animatedValue, visible } = useTabBarVisibility();

  const translateY = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [116, 0],
  });

  return (
    <Animated.View
      pointerEvents={visible ? "auto" : "none"}
      style={[
        styles.tabBarShell,
        {
          opacity: animatedValue,
          transform: [{ translateY }],
        },
      ]}
    >
      <BottomTabBar {...props} />
    </Animated.View>
  );
}

function TabsContent() {
  return (
    <Tabs
      tabBar={(props) => <AnimatedTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarActiveTintColor: TotsyColors.primary,
        tabBarInactiveTintColor: "#B0A59C",
        tabBarHideOnKeyboard: false,
        tabBarStyle: styles.tabBar,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Anasayfa",
          tabBarIcon: ({ color, focused }) => (
            <TabBarItem focused={focused} color={color} label="Anasayfa" icon={<House size={22} color={focused ? TotsyColors.primary : color} strokeWidth={2.4} />} />
          ),
        }}
      />
      <Tabs.Screen
        name="program"
        options={{
          title: "Etkinlikler",
          tabBarIcon: ({ color, focused }) => (
            <TabBarItem focused={focused} color={color} label="Etkinlikler" icon={<CalendarDays size={22} color={focused ? TotsyColors.primary : color} strokeWidth={2.4} />} />
          ),
        }}
      />
      <Tabs.Screen
        name="qr"
        options={{
          title: "QR",
          tabBarIcon: ({ color, focused }) => (
            <TabBarItem focused={focused} color={color} label="QR" center icon={<QrCode size={24} color={focused ? TotsyColors.white : TotsyColors.primary} strokeWidth={2.4} />} />
          ),
        }}
      />
      <Tabs.Screen
        name="campaigns"
        options={{
          title: "Kampanya",
          tabBarIcon: ({ color, focused }) => (
            <TabBarItem focused={focused} color={color} label="Kampanya" icon={<Tag size={22} color={focused ? TotsyColors.primary : color} strokeWidth={2.4} />} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profil",
          tabBarIcon: ({ color, focused }) => (
            <TabBarItem focused={focused} color={color} label="Profil" icon={<User size={22} color={focused ? TotsyColors.primary : color} strokeWidth={2.4} />} />
          ),
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}

export default function TabsLayout() {
  return (
    <TabBarVisibilityProvider>
      <TabsContent />
    </TabBarVisibilityProvider>
  );
}

const styles = StyleSheet.create({
  tabBarShell: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
  },
  tabBar: {
    position: "absolute",
    left: 14,
    right: 14,
    bottom: 10,
    height: 88,
    backgroundColor: "rgba(255,251,246,0.98)",
    borderRadius: 30,
    borderTopWidth: 0,
    borderWidth: 1,
    borderColor: TotsyColors.border,
    paddingHorizontal: 8,
    paddingTop: 10,
    paddingBottom: 10,
    shadowColor: "#5D3C31",
    shadowOpacity: 0.14,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 14,
  },
  tabItemOuter: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  tabItemInner: {
    width: "100%",
    maxWidth: 86,
    minHeight: 58,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
    paddingVertical: 6,
  },
  tabItemInnerActive: {
    backgroundColor: "rgba(255,237,228,0.96)",
  },
  tabItemInnerCenter: {
    marginTop: -24,
    minHeight: 72,
    borderRadius: 26,
    backgroundColor: "transparent",
  },
  tabItemInnerCenterActive: {
    backgroundColor: "transparent",
  },
  tabIconWrap: {
    marginBottom: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  tabIconWrapCenter: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: "#FFF8F2",
    borderWidth: 1.5,
    borderColor: "#F3D1BF",
    marginBottom: 6,
    shadowColor: "#5D3C31",
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  tabIconWrapCenterActive: {
    backgroundColor: TotsyColors.primary,
    borderColor: TotsyColors.primary,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: "800",
    textAlign: "center",
  },
  tabLabelCenter: {
    color: TotsyColors.primary,
  },
});

