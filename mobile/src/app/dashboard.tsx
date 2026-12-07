import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';

const API_URL = 'https://customerconnect-amyn.onrender.com';

type DashboardData = {
  total_revenue: number;
  total_expenses: number;
  net_cash_flow: number;
  total_orders: number;
  total_customers: number;
  total_products: number;
  total_payments: number;
};

const formatCurrency = (value: number) =>
  '₹' + Number(value || 0).toLocaleString('en-IN', {
    maximumFractionDigits: 2,
  });

const menuItems = [
  { label: 'Customers', route: '/customers', icon: '♙' },
  { label: 'Orders', route: '/orders', icon: '▤' },
  { label: 'Payments', route: '/payments', icon: '₹' },
  { label: 'Inventory', route: '/inventory', icon: '▣' },
  { label: 'Expenses', route: '/expenses', icon: '↗' },
  { label: 'Reports', route: '/reports', icon: '▥' },
  { label: 'Reminders', route: '/reminders', icon: '◷' },
  { label: 'AI Assistant', route: '/ai-assistant', icon: '✧' },
  { label: 'Settings', route: '/settings', icon: '⚙' },
] as const;

export default function DashboardScreen() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [menuVisible, setMenuVisible] = useState(false);
  const [businessName] = useState('CustomerConnect Business');

  const [dashboard, setDashboard] = useState<DashboardData>({
    total_revenue: 0,
    total_expenses: 0,
    net_cash_flow: 0,
    total_orders: 0,
    total_customers: 0,
    total_products: 0,
    total_payments: 0,
  });

  const loadDashboard = async () => {
    try {
      setError('');

      const token = await SecureStore.getItemAsync('access_token');

      if (!token) {
        router.replace('/');
        return;
      }

      const response = await fetch(`${API_URL}/api/dashboard/summary`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      });

      if (response.status === 401) {
        await SecureStore.deleteItemAsync('access_token');
        router.replace('/');
        return;
      }

      if (!response.ok) {
        throw new Error(`Server error: ${response.status}. Please try again.`);
      }

      const data = await response.json();

      setDashboard({
        total_revenue: Number(data.total_revenue || 0),
        total_expenses: Number(data.total_expenses || 0),
        net_cash_flow: Number(data.net_cash_flow || 0),
        total_orders: Number(data.total_orders || 0),
        total_customers: Number(data.total_customers || 0),
        total_products: Number(data.total_products || 0),
        total_payments: Number(data.total_payments || 0),
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load dashboard data.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    loadDashboard();
  };

  const handleLogout = async () => {
    setMenuVisible(false);
    await SecureStore.deleteItemAsync('access_token');
    router.replace('/');
  };

  const openScreen = (
    route:
      | '/customers'
      | '/orders'
      | '/payments'
      | '/inventory'
      | '/expenses'
      | '/reports'
      | '/reminders'
      | '/ai-assistant'
      | '/settings'
  ) => {
    setMenuVisible(false);
    router.push(route);
  };

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#173B72" />
        <Text style={styles.loadingText}>Loading your business data...</Text>
      </View>
    );
  }

  return (
    <>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
      >
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Pressable
              style={styles.menuButton}
              onPress={() => setMenuVisible(true)}
            >
              <Text style={styles.menuIcon}>☰</Text>
            </Pressable>

            <View>
              <Text style={styles.brand}>CustomerConnect</Text>
              <Text style={styles.welcome}>Welcome back!</Text>
            </View>
          </View>
        </View>

        <View style={styles.businessCard}>
          <Text style={styles.businessLabel}>BUSINESS WORKSPACE</Text>
          <Text style={styles.businessName}>{businessName}</Text>
          <Text style={styles.businessDescription}>
            Manage your business from one place.
          </Text>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Business Overview</Text>

          <Pressable
            style={styles.refreshButton}
            onPress={handleRefresh}
            disabled={refreshing}
          >
            {refreshing ? (
              <ActivityIndicator color="#173B72" size="small" />
            ) : (
              <Text style={styles.refreshText}>Refresh</Text>
            )}
          </Pressable>
        </View>

        {error ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{error}</Text>
            <Text style={styles.errorHint}>
              Your dashboard data could not be loaded. Please tap Refresh to try again.
            </Text>
          </View>
        ) : null}

        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Revenue</Text>
            <Text style={styles.statValue}>{formatCurrency(dashboard.total_revenue)}</Text>
            <Text style={styles.statHint}>Completed payments</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Orders</Text>
            <Text style={styles.statValue}>{dashboard.total_orders}</Text>
            <Text style={styles.statHint}>Total orders</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Customers</Text>
            <Text style={styles.statValue}>{dashboard.total_customers}</Text>
            <Text style={styles.statHint}>Registered customers</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Expenses</Text>
            <Text style={styles.statValue}>{formatCurrency(dashboard.total_expenses)}</Text>
            <Text style={styles.statHint}>Recorded expenses</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Net Cash Flow</Text>
            <Text style={styles.statValue}>{formatCurrency(dashboard.net_cash_flow)}</Text>
            <Text style={styles.statHint}>Revenue minus expenses</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Products</Text>
            <Text style={styles.statValue}>{dashboard.total_products}</Text>
            <Text style={styles.statHint}>Registered products</Text>
          </View>
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>Your business, simplified.</Text>
          <Text style={styles.infoText}>
            Your CustomerConnect mobile dashboard is now connected to your business data.
          </Text>
        </View>

        <Text style={styles.footer}>Manage Better. Grow Smarter.</Text>
      </ScrollView>

      <Modal
        visible={menuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuVisible(false)}
      >
        <View style={styles.modalContainer}>
          <Pressable
            style={styles.overlay}
            onPress={() => setMenuVisible(false)}
          />

          <View style={styles.drawer}>
            <View style={styles.drawerHeader}>
              <Text style={styles.drawerBrand}>CustomerConnect</Text>
              <Text style={styles.drawerSubtitle}>BUSINESS WORKSPACE</Text>
            </View>

            <ScrollView
              style={styles.drawerScroll}
              showsVerticalScrollIndicator={false}
            >
              <Text style={styles.menuSection}>MAIN MENU</Text>

              <Pressable
                style={styles.activeMenuItem}
                onPress={() => setMenuVisible(false)}
              >
                <Text style={styles.activeMenuText}>▦   Dashboard</Text>
              </Pressable>

              {menuItems.slice(0, 5).map((item) => (
                <Pressable
                  key={item.route}
                  style={styles.menuItem}
                  onPress={() => openScreen(item.route)}
                >
                  <Text style={styles.menuItemText}>
                    {item.icon}   {item.label}
                  </Text>
                </Pressable>
              ))}

              <View style={styles.drawerDivider} />

              <Text style={styles.menuSection}>BUSINESS INSIGHTS</Text>

              {menuItems.slice(5, 7).map((item) => (
                <Pressable
                  key={item.route}
                  style={styles.menuItem}
                  onPress={() => openScreen(item.route)}
                >
                  <Text style={styles.menuItemText}>
                    {item.icon}   {item.label}
                  </Text>
                </Pressable>
              ))}

              <View style={styles.drawerDivider} />

              <Text style={styles.menuSection}>SMART FEATURES</Text>

              {menuItems.slice(7).map((item) => (
                <Pressable
                  key={item.route}
                  style={styles.menuItem}
                  onPress={() => openScreen(item.route)}
                >
                  <Text style={styles.menuItemText}>
                    {item.icon}   {item.label}
                  </Text>
                </Pressable>
              ))}

              <View style={styles.drawerDivider} />

              <Pressable
                style={styles.menuItem}
                onPress={handleLogout}
              >
                <Text style={styles.logoutMenuText}>↪   Logout</Text>
              </Pressable>

              <View style={styles.drawerBottomSpace} />
            </ScrollView>

            <View style={styles.drawerFooter}>
              <Text style={styles.drawerFooterText}>
                Manage Better. Grow Smarter.
              </Text>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F3F6FC',
  },
  content: {
    padding: 22,
    paddingTop: 55,
    paddingBottom: 35,
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F3F6FC',
  },
  loadingText: {
    color: '#697586',
    marginTop: 14,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 25,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#E5ECF7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuIcon: {
    fontSize: 24,
    color: '#173B72',
    fontWeight: '700',
  },
  brand: {
    fontSize: 19,
    fontWeight: '800',
    color: '#173B72',
  },
  welcome: {
    fontSize: 13,
    color: '#788496',
    marginTop: 5,
  },
  businessCard: {
    backgroundColor: '#173B72',
    padding: 23,
    borderRadius: 18,
    marginBottom: 28,
  },
  businessLabel: {
    color: '#C7D8F2',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  businessName: {
    color: '#FFFFFF',
    fontSize: 23,
    fontWeight: '800',
    marginTop: 12,
  },
  businessDescription: {
    color: '#DCE7F7',
    fontSize: 13,
    marginTop: 7,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#172B4D',
  },
  refreshButton: {
    backgroundColor: '#E5ECF7',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 9,
    minWidth: 75,
    alignItems: 'center',
  },
  refreshText: {
    color: '#173B72',
    fontWeight: '700',
  },
  errorCard: {
    backgroundColor: '#FFF0F0',
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
  },
  errorText: {
    color: '#B42318',
    fontWeight: '700',
  },
  errorHint: {
    color: '#7A3333',
    fontSize: 12,
    marginTop: 6,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  statCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 16,
    minHeight: 120,
    elevation: 2,
  },
  statLabel: {
    fontSize: 13,
    color: '#788496',
    fontWeight: '600',
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    color: '#173B72',
    marginTop: 12,
  },
  statHint: {
    fontSize: 11,
    color: '#929BAA',
    marginTop: 5,
  },
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 20,
    marginTop: 22,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#172B4D',
  },
  infoText: {
    color: '#788496',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 8,
  },
  footer: {
    textAlign: 'center',
    color: '#929BAA',
    fontSize: 12,
    marginTop: 28,
  },
  modalContainer: {
    flex: 1,
    flexDirection: 'row',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  drawer: {
    width: 285,
    height: '100%',
    backgroundColor: '#FFFFFF',
    paddingTop: 60,
    paddingHorizontal: 18,
    elevation: 10,
  },
  drawerHeader: {
    paddingBottom: 25,
    borderBottomWidth: 1,
    borderBottomColor: '#E8EDF5',
  },
  drawerBrand: {
    fontSize: 21,
    fontWeight: '800',
    color: '#173B72',
  },
  drawerSubtitle: {
    color: '#929BAA',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginTop: 7,
  },
  drawerScroll: {
    flex: 1,
  },
  menuSection: {
    color: '#929BAA',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 22,
    marginBottom: 12,
    letterSpacing: 1,
  },
  activeMenuItem: {
    backgroundColor: '#EAF0FA',
    padding: 15,
    borderRadius: 11,
    marginBottom: 8,
  },
  activeMenuText: {
    color: '#173B72',
    fontSize: 15,
    fontWeight: '700',
  },
  menuItem: {
    padding: 15,
    borderRadius: 11,
    marginBottom: 8,
  },
  menuItemText: {
    color: '#697586',
    fontSize: 15,
    fontWeight: '600',
  },
  drawerDivider: {
    height: 1,
    backgroundColor: '#E8EDF5',
    marginVertical: 10,
  },
  logoutMenuText: {
    color: '#B42318',
    fontSize: 15,
    fontWeight: '700',
  },
  drawerFooter: {
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: '#E8EDF5',
  },
  drawerFooterText: {
    color: '#929BAA',
    fontSize: 12,
  },
  drawerBottomSpace: {
    height: 20,
  },
});
