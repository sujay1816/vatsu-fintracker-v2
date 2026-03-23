import { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import { loadState, saveState } from './storage.js';
import { generateId } from '../utils/formatters.js';

const AppContext = createContext(null);

function reducer(state, action) {
  switch (action.type) {
    case 'ADD_EXPENSE': {
      const expense = { id: generateId(), ...action.payload, createdAt: new Date().toISOString() };
      return { ...state, expenses: [expense, ...state.expenses], xp: (state.xp||0) + 5 };
    }
    case 'UPDATE_EXPENSE':
      return { ...state, expenses: state.expenses.map(e => e.id === action.payload.id ? { ...e, ...action.payload } : e) };
    case 'DELETE_EXPENSE':
      return { ...state, expenses: state.expenses.filter(e => e.id !== action.payload) };

    case 'SET_INCOME': {
      const { month, amount, source } = action.payload;
      const existing = state.incomes.find(i => i.month === month);
      let incomes;
      if (existing) {
        incomes = state.incomes.map(i => i.month === month ? { ...i, amount, source: source||i.source } : i);
      } else {
        incomes = [{ id: generateId(), month, amount, source: source||'Salary' }, ...state.incomes];
      }
      return { ...state, incomes };
    }
    case 'DELETE_INCOME':
      return { ...state, incomes: state.incomes.filter(i => i.id !== action.payload) };

    case 'SET_BUDGET': {
      const { category, month, limit } = action.payload;
      const existing = state.budgets.find(b => b.category === category && b.month === month);
      let budgets;
      if (existing) {
        budgets = state.budgets.map(b => (b.category===category && b.month===month) ? { ...b, limit } : b);
      } else {
        budgets = [...state.budgets, { id: generateId(), category, month, limit }];
      }
      return { ...state, budgets };
    }
    case 'DELETE_BUDGET':
      return { ...state, budgets: state.budgets.filter(b => b.id !== action.payload) };

    case 'ADD_GOAL': {
      const goal = { id: generateId(), currentAmount: 0, ...action.payload, createdAt: new Date().toISOString() };
      return { ...state, goals: [...state.goals, goal], xp: (state.xp||0) + 20 };
    }
    case 'UPDATE_GOAL':
      return { ...state, goals: state.goals.map(g => g.id === action.payload.id ? { ...g, ...action.payload } : g) };
    case 'DELETE_GOAL':
      return { ...state, goals: state.goals.filter(g => g.id !== action.payload) };
    case 'ADD_TO_GOAL': {
      const { id, amount } = action.payload;
      return {
        ...state,
        goals: state.goals.map(g => {
          if (g.id !== id) return g;
          const newAmt = Math.min(g.currentAmount + amount, g.targetAmount);
          return { ...g, currentAmount: newAmt, completed: newAmt >= g.targetAmount };
        }),
        xp: (state.xp||0) + 10,
      };
    }

    case 'UPDATE_PROFILE':
      return { ...state, profile: { ...state.profile, ...action.payload } };
    case 'UPDATE_SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.payload } };
    case 'ADD_CUSTOM_CATEGORY': {
      const cats = state.settings.customCategories || [];
      if (cats.includes(action.payload)) return state;
      return { ...state, settings: { ...state.settings, customCategories: [...cats, action.payload] } };
    }

    case 'LOG_STREAK': {
      const today = new Date().toISOString().split('T')[0];
      if (state.lastLogDate === today) return state;
      const yesterday = new Date(Date.now()-86400000).toISOString().split('T')[0];
      const newStreak = state.lastLogDate === yesterday ? (state.logStreak||0) + 1 : 1;
      return { ...state, lastLogDate: today, logStreak: newStreak, xp: (state.xp||0) + 3 };
    }
    case 'EARN_BADGE':
      if ((state.badges||[]).includes(action.payload)) return state;
      return { ...state, badges: [...(state.badges||[]), action.payload], xp: (state.xp||0) + 50 };

    case 'RESET_ALL':
      return { ...action.payload };

    default: return state;
  }
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, null, loadState);

  useEffect(() => { saveState(state); }, [state]);

  const actions = {
    addExpense: useCallback((data) => {
      dispatch({ type: 'ADD_EXPENSE', payload: data });
      dispatch({ type: 'LOG_STREAK' });
    }, []),
    updateExpense: useCallback((data) => dispatch({ type: 'UPDATE_EXPENSE', payload: data }), []),
    deleteExpense: useCallback((id) => dispatch({ type: 'DELETE_EXPENSE', payload: id }), []),

    setIncome: useCallback((data) => dispatch({ type: 'SET_INCOME', payload: data }), []),
    deleteIncome: useCallback((id) => dispatch({ type: 'DELETE_INCOME', payload: id }), []),

    setBudget: useCallback((data) => dispatch({ type: 'SET_BUDGET', payload: data }), []),
    deleteBudget: useCallback((id) => dispatch({ type: 'DELETE_BUDGET', payload: id }), []),

    addGoal: useCallback((data) => dispatch({ type: 'ADD_GOAL', payload: data }), []),
    updateGoal: useCallback((data) => dispatch({ type: 'UPDATE_GOAL', payload: data }), []),
    deleteGoal: useCallback((id) => dispatch({ type: 'DELETE_GOAL', payload: id }), []),
    addToGoal: useCallback((id, amount) => dispatch({ type: 'ADD_TO_GOAL', payload: { id, amount } }), []),

    updateProfile: useCallback((data) => dispatch({ type: 'UPDATE_PROFILE', payload: data }), []),
    updateSettings: useCallback((data) => dispatch({ type: 'UPDATE_SETTINGS', payload: data }), []),
    addCustomCategory: useCallback((cat) => dispatch({ type: 'ADD_CUSTOM_CATEGORY', payload: cat }), []),
    earnBadge: useCallback((b) => dispatch({ type: 'EARN_BADGE', payload: b }), []),
    resetAll: useCallback((s) => dispatch({ type: 'RESET_ALL', payload: s }), []),
  };

  return <AppContext.Provider value={{ state, ...actions }}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be inside AppProvider');
  return ctx;
}
