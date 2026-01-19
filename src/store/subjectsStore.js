import React, { createContext, useContext, useEffect, useReducer } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'attendance:subjects:v1';

const SubjectsContext = createContext(null);

function subjectsReducer(state, action) {
  switch (action.type) {
    case 'LOAD':
      return action.payload || [];
    case 'ADD_SUBJECT':
      return [...state, action.payload];
    case 'UPDATE_SUBJECT':
      return state.map(s => (s.id === action.payload.id ? action.payload : s));
    case 'ARCHIVE_SUBJECT':
      return state.map(s => (s.id === action.id ? { ...s, archived: true } : s));
    default:
      return state;
  }
}

export function SubjectsProvider({ children }) {
  const [subjects, dispatch] = useReducer(subjectsReducer, []);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then(raw => {
        if (!raw) return;
        const parsed = JSON.parse(raw);
        dispatch({ type: 'LOAD', payload: parsed });
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(subjects)).catch(() => {});
  }, [subjects]);

  const addSubject = subject => {
    dispatch({ type: 'ADD_SUBJECT', payload: subject });
  };

  const updateSubject = subject => {
    dispatch({ type: 'UPDATE_SUBJECT', payload: subject });
  };

  const archiveSubject = id => {
    dispatch({ type: 'ARCHIVE_SUBJECT', id });
  };

  const value = { subjects, addSubject, updateSubject, archiveSubject };

  return <SubjectsContext.Provider value={value}>{children}</SubjectsContext.Provider>;
}

export function useSubjects() {
  const ctx = useContext(SubjectsContext);
  if (!ctx) {
    throw new Error('useSubjects must be used within SubjectsProvider');
  }
  return ctx;
}
