import { Session } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { supabase } from '../../lib/supabase';

type Note = {
  id: string;
  content: string;
};

type AuthMode = 'login' | 'register';

export default function Index() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [notes, setNotes] = useState<Note[]>([]);
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [isDark, setIsDark] = useState(false);

  const colors = {
    background: isDark ? '#121212' : '#f2f2f2',
    surface: isDark ? '#1e1e1e' : '#ffffff',
    text: isDark ? '#f5f5f5' : '#111111',
    secondary: isDark ? '#aaaaaa' : '#666666',
    border: isDark ? '#444444' : '#bdbdbd',
    card: isDark ? '#292929' : '#eef2f8',
    button: isDark ? '#eeeeee' : '#262626',
    buttonText: isDark ? '#111111' : '#ffffff',
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) setMessage(error.message);
      setSession(data.session);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, newSession) => setSession(newSession)
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let active = true;

    async function loadNotes() {
      if (!session?.user) {
        setNotes([]);
        return;
      }

      setLoading(true);
      setMessage('');

      const { data, error } = await supabase
        .from('notes')
        .select('id, content')
        .eq('user_id', session.user.id)
        .order('id', { ascending: false });

      if (!active) return;

      if (error) setMessage(error.message);
      else setNotes(data ?? []);

      setLoading(false);
    }

    loadNotes();
    return () => {
      active = false;
    };
  }, [session?.user.id]);

  async function handleAuth() {
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      setMessage('Unesi e-mail i lozinku.');
      return;
    }
    if (password.length < 6) {
      setMessage('Lozinka mora imati najmanje 6 znakova.');
      return;
    }

    setAuthBusy(true);
    setMessage('');

    try {
      if (authMode === 'register') {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
        });
        if (error) throw error;

        if (!data.session) {
          setMessage('Registracija je uspješna! Provjeri e-mail i potvrdi račun.');
        } else {
          setMessage('Račun je uspješno kreiran.');
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) throw error;
      }
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : 'Došlo je do pogreške.');
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleGoogleLogin() {
    setAuthBusy(true);
    setMessage('');

    try {
      const redirectTo =
        typeof window !== 'undefined' ? window.location.origin : undefined;

      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo },
      });
      if (error) throw error;
    } catch (error: unknown) {
      setMessage(
        error instanceof Error ? error.message : 'Google prijava nije uspjela.'
      );
      setAuthBusy(false);
    }
  }

  async function saveNote() {
    const text = content.trim();
    if (!text || !session?.user || saving) return;

    setSaving(true);
    setMessage('');

    try {
      const { data, error } = await supabase
        .from('notes')
        .insert({ content: text, user_id: session.user.id })
        .select('id, content')
        .single();

      if (error) throw error;
      setNotes((previous) => [data, ...previous]);
      setContent('');
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : 'Spremanje nije uspjelo.');
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      setMessage(error.message);
    } else {
      setEmail('');
      setPassword('');
      setMessage('');
    }
  }

  function ThemeButton() {
    return (
      <Pressable
        onPress={() => setIsDark((previous) => !previous)}
        style={[styles.themeButton, { borderColor: colors.border }]}
      >
        <Text style={{ color: colors.text, fontWeight: '600' }}>
          {isDark ? '☀ Light mode' : '☾ Dark mode'}
        </Text>
      </Pressable>
    );
  }

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.text} />
      </View>
    );
  }

  if (!session) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <View style={styles.authContainer}>
          <View style={styles.authHeader}>
            <Text style={[styles.heading, { color: colors.text }]}>My Notes</Text>
            <ThemeButton />
          </View>

          <Text style={[styles.subheading, { color: colors.text }]}>
            {authMode === 'login' ? 'Login' : 'Create account'}
          </Text>

          <TextInput
            style={[styles.input, {
              backgroundColor: colors.surface,
              color: colors.text,
              borderColor: colors.border,
            }]}
            placeholder="E-mail"
            placeholderTextColor={colors.secondary}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <TextInput
            style={[styles.input, {
              backgroundColor: colors.surface,
              color: colors.text,
              borderColor: colors.border,
            }]}
            placeholder="Password"
            placeholderTextColor={colors.secondary}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
          />

          <Pressable
            style={[
              styles.saveButton,
              { backgroundColor: colors.button },
              authBusy && styles.disabled,
            ]}
            onPress={handleAuth}
            disabled={authBusy}
          >
            <Text style={[styles.saveButtonText, { color: colors.buttonText }]}>
              {authBusy ? 'PLEASE WAIT...' : authMode === 'login' ? 'LOGIN' : 'REGISTER'}
            </Text>
          </Pressable>

          <Text style={[styles.orText, { color: colors.secondary }]}>OR</Text>

          <Pressable
            style={[
              styles.googleButton,
              { backgroundColor: colors.surface, borderColor: colors.border },
              authBusy && styles.disabled,
            ]}
            onPress={handleGoogleLogin}
            disabled={authBusy}
          >
            <Text style={[styles.googleText, { color: colors.text }]}>
              🌐 Continue with Google
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              setAuthMode(authMode === 'login' ? 'register' : 'login');
              setMessage('');
            }}
          >
            <Text style={[styles.switchText, { color: colors.secondary }]}>
              {authMode === 'login'
                ? "Don't have an account? Register"
                : 'Already have an account? Login'}
            </Text>
          </Pressable>

          {!!message && <Text style={styles.message}>{message}</Text>}
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <Text style={[styles.heading, { color: colors.text }]}>My Notes</Text>
        <View style={styles.headerActions}>
          <ThemeButton />
          <Pressable onPress={handleLogout}>
            <Text style={styles.logout}>LOGOUT</Text>
          </Pressable>
        </View>
      </View>

      <Text style={[styles.userEmail, { color: colors.secondary }]}>
        {session.user.email}
      </Text>

      <TextInput
        style={[styles.noteInput, {
          backgroundColor: colors.surface,
          color: colors.text,
          borderColor: colors.border,
        }]}
        placeholder="Write a note..."
        placeholderTextColor={colors.secondary}
        value={content}
        onChangeText={setContent}
        multiline
        textAlignVertical="top"
      />

      <Pressable
        style={[
          styles.saveButton,
          { backgroundColor: colors.button },
          (!content.trim() || saving) && styles.disabled,
        ]}
        onPress={saveNote}
        disabled={!content.trim() || saving}
      >
        <Text style={[styles.saveButtonText, { color: colors.buttonText }]}>
          {saving ? 'SAVING...' : 'SAVE NOTE'}
        </Text>
      </Pressable>

      <Text style={[styles.subheading, { color: colors.text }]}>Saved notes</Text>

      {notes.length === 0 ? (
        <Text style={[styles.emptyText, { color: colors.secondary }]}>
          No saved notes yet.
        </Text>
      ) : (
        <View style={styles.notesList}>
          {notes.map((note) => (
            <View key={note.id} style={[styles.noteCard, { backgroundColor: colors.card }]}>
              <Text style={[styles.noteText, { color: colors.text }]}>{note.content}</Text>
            </View>
          ))}
        </View>
      )}

      {!!message && <Text style={styles.message}>{message}</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  container: {
    paddingHorizontal: 24,
    paddingTop: 52,
    paddingBottom: 48,
    gap: 16,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
  authContainer: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    marginTop: 100,
    paddingHorizontal: 24,
    gap: 16,
  },
  authHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heading: { fontSize: 30, lineHeight: 38, fontWeight: '700' },
  subheading: { fontSize: 22, lineHeight: 28, fontWeight: '700', marginTop: 12 },
  input: { minHeight: 52, borderWidth: 1, borderRadius: 8, padding: 14, fontSize: 16 },
  noteInput: { minHeight: 136, borderWidth: 1, borderRadius: 9, padding: 16, fontSize: 17 },
  saveButton: {
    minHeight: 44,
    borderRadius: 3,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  saveButtonText: { fontSize: 14, fontWeight: '600' },
  disabled: { opacity: 0.4 },
  googleButton: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleText: { fontSize: 16, fontWeight: '600' },
  orText: { textAlign: 'center', fontSize: 13, fontWeight: '600' },
  switchText: { textAlign: 'center', fontSize: 15, paddingVertical: 8 },
  message: { color: '#dc4444', fontSize: 14, lineHeight: 21 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  themeButton: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8 },
  logout: { fontSize: 14, fontWeight: '700', color: '#dc4444' },
  userEmail: { fontSize: 14 },
  notesList: { gap: 16 },
  noteCard: { paddingHorizontal: 18, paddingVertical: 18, borderRadius: 8 },
  noteText: { fontSize: 16, lineHeight: 24 },
  emptyText: { fontSize: 16 },
});
