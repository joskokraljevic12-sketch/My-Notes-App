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

// Dijelimo početno povezivanje kako se anonimna prijava ne bi pokrenula više puta.
let connection: Promise<string> | undefined;

function connect() {
  if (!connection) {
    connection = (async () => {
      const { data, error } = await supabase.auth.getSession();
      if (error) throw error;

      // Ako sesija već postoji, koristimo isti korisnički identitet.
      if (data.session) {
        return data.session.user.id;
      }

      // Prvi posjet: kreira se anonimni korisnik bez zaslona za prijavu.
      const result = await supabase.auth.signInAnonymously();
      if (result.error) throw result.error;
      if (!result.data.user) {
        throw new Error('Povezivanje nije uspjelo. Pokušaj ponovno.');
      }

      return result.data.user.id;
    })().catch((error: unknown) => {
      connection = undefined;
      throw error;
    });
  }

  return connection;
}

export default function Index() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [content, setContent] = useState('');
  const [userId, setUserId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  // Pri otvaranju aplikacije poveži se sa Supabaseom i učitaj spremljene bilješke.
  useEffect(() => {
    let active = true;

    async function loadNotes() {
      try {
        const id = await connect();
        const { data, error } = await supabase
          .from('notes')
          .select('id, content')
          .eq('user_id', id);

        if (error) throw error;

        if (active) {
          setUserId(id);
          setNotes(data ?? []);
        }
      } catch (error: unknown) {
        if (active) {
          setMessage(
            error instanceof Error
              ? error.message
              : 'Učitavanje bilješki nije uspjelo.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadNotes();
    return () => {
      active = false;
    };
  }, []);

  async function saveNote() {
    const text = content.trim();
    if (!text || !userId || saving) return;

    setSaving(true);
    setMessage('');

    try {
      const { data, error } = await supabase
        .from('notes')
        .insert({
          content: text,
          user_id: userId,
        })
        .select('id, content')
        .single();

      if (error) throw error;

      setNotes((previous) => [data, ...previous]);
      setContent('');
    } catch (error: unknown) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Spremanje bilješke nije uspjelo.'
      );
    } finally {
      setSaving(false);
    }
  }

  const buttonDisabled = !userId || !content.trim() || saving;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.heading}>My Notes</Text>

      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator size="small" color="#555555" />
          <Text style={styles.loadingText}>Loading notes...</Text>
        </View>
      ) : (
        <>
          <TextInput
            style={styles.input}
            placeholder="Write a note..."
            placeholderTextColor="#858585"
            value={content}
            onChangeText={setContent}
            multiline
            textAlignVertical="top"
            editable={!!userId && !saving}
            accessibilityLabel="Write a note"
          />

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: buttonDisabled }}
            onPress={saveNote}
            disabled={buttonDisabled}
            style={({ pressed }) => [
              styles.saveButton,
              buttonDisabled && styles.saveButtonDisabled,
              pressed && !buttonDisabled && styles.saveButtonPressed,
            ]}
          >
            <Text
              style={[
                styles.saveButtonText,
                buttonDisabled && styles.saveButtonTextDisabled,
              ]}
            >
              {saving ? 'SAVING...' : 'SAVE NOTE'}
            </Text>
          </Pressable>

          <Text style={styles.subheading}>Saved notes</Text>

          {notes.length === 0 ? (
            <Text style={styles.emptyText}>
              No saved notes yet. Write your first note above.
            </Text>
          ) : (
            <View style={styles.notesList}>
              {notes.map((note) => (
                <View key={note.id} style={styles.noteCard}>
                  <Text style={styles.noteText}>{note.content}</Text>
                </View>
              ))}
            </View>
          )}
        </>
      )}

      {!!message && <Text style={styles.error}>{message}</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#f2f2f2',
  },
  container: {
    paddingHorizontal: 24,
    paddingTop: 52,
    paddingBottom: 48,
    gap: 16,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
  heading: {
    fontSize: 30,
    lineHeight: 38,
    fontWeight: '700',
    color: '#111111',
    marginBottom: 1,
  },
  input: {
    minHeight: 136,
    borderWidth: 1,
    borderColor: '#bdbdbd',
    borderRadius: 9,
    padding: 16,
    fontSize: 17,
    lineHeight: 23,
    backgroundColor: '#ffffff',
    color: '#111111',
  },
  saveButton: {
    minHeight: 42,
    borderRadius: 2,
    backgroundColor: '#262626',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  saveButtonDisabled: {
    backgroundColor: '#dedede',
  },
  saveButtonPressed: {
    opacity: 0.78,
  },
  saveButtonText: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.2,
    color: '#ffffff',
  },
  saveButtonTextDisabled: {
    color: '#929292',
  },
  subheading: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    color: '#111111',
    marginTop: 16,
    marginBottom: 2,
  },
  notesList: {
    gap: 16,
  },
  noteCard: {
    paddingHorizontal: 18,
    paddingVertical: 18,
    borderRadius: 8,
    backgroundColor: '#eef2f8',
  },
  noteText: {
    fontSize: 16,
    lineHeight: 24,
    color: '#202020',
  },
  emptyText: {
    fontSize: 16,
    lineHeight: 23,
    color: '#666666',
    paddingHorizontal: 2,
  },
  loading: {
    minHeight: 190,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 14,
    color: '#666666',
  },
  error: {
    color: '#b91c1c',
    fontSize: 14,
    lineHeight: 20,
  },
});
