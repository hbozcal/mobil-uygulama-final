import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

export default function App() {
  return (
    <View style={styles.container}>
      <View style={styles.mark}>
        <Text style={styles.markLetter}>K</Text>
      </View>
      <Text style={styles.title}>KomşuKapısı</Text>
      <Text style={styles.subtitle}>Mahallede ihtiyaç ve teklif,</Text>
      <Text style={styles.subtitle}>WhatsApp’ta kaybolmadan.</Text>
      <StatusBar style="dark" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F6F2',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  mark: {
    width: 72,
    height: 72,
    borderWidth: 3,
    borderColor: '#1C2B24',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  markLetter: {
    fontSize: 32,
    fontWeight: '700',
    color: '#1C2B24',
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#1C2B24',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#5C6D64',
    textAlign: 'center',
    lineHeight: 24,
  },
});
