import React from 'react';
import { MatchRule, MatchOperator } from '../types';
import { Trash2, Plus, Info } from 'lucide-react';

interface RuleBuilderProps {
  rules: MatchRule[];
  setRules: React.Dispatch<React.SetStateAction<MatchRule[]>>;
  cols1: string[];
  cols2: string[];
}

export const RuleBuilder: React.FC<RuleBuilderProps> = ({ rules, setRules, cols1, cols2 }) => {
  const addRule = () => {
    const newRule: MatchRule = {
      id: crypto.randomUUID(),
      col1: cols1[0] || '',
      col2: cols2[0] || '',
      operator: MatchOperator.EQUALS,
    };
    setRules([...rules, newRule]);
  };

  const removeRule = (id: string) => {
    setRules(rules.filter((r) => r.id !== id));
  };

  const updateRule = (id: string, field: keyof MatchRule, value: string) => {
    setRules(
      rules.map((r) => (r.id === id ? { ...r, [field]: value } : r))
    );
  };

  const operatorLabels: Record<MatchOperator, string> = {
    [MatchOperator.EQUALS]: 'Equals (=)',
    [MatchOperator.CONTAINS]: 'Contains (T1 inside T2)',
    [MatchOperator.IS_CONTAINED_IN]: 'Is Contained In (T1 inside T2)', 
    [MatchOperator.STARTS_WITH]: 'Starts With',
    [MatchOperator.ENDS_WITH]: 'Ends With',
  };

  // Correction: "Contains" usually implies Subject contains Query. 
  // Prompt: "Col A (T1) contained in Col B (T2)". This means T2.includes(T1).
  // I mapped IS_CONTAINED_IN to this logic in matchingLogic.ts.
  // Let's make the UI clear.
  
  return (
    <div className="space-y-4">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-start gap-3">
        <Info className="text-blue-600 shrink-0 mt-0.5" size={20} />
        <div className="text-sm text-blue-800">
          <p className="font-semibold">Define Matching Logic</p>
          <p>Rows will be matched only if <strong>ALL</strong> conditions below are met (AND logic).</p>
        </div>
      </div>

      {rules.map((rule, index) => (
        <div key={rule.id} className="flex flex-col md:flex-row items-end md:items-center gap-3 p-4 bg-white border rounded-lg shadow-sm">
          <div className="flex-1 w-full">
            <label className="block text-xs font-medium text-gray-500 mb-1">Table 1 Column</label>
            <select
              className="w-full border-gray-300 rounded-md shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
              value={rule.col1}
              onChange={(e) => updateRule(rule.id, 'col1', e.target.value)}
            >
              {cols1.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div className="w-full md:w-48">
             <label className="block text-xs font-medium text-gray-500 mb-1">Condition</label>
             <select
              className="w-full border-gray-300 rounded-md shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
              value={rule.operator}
              onChange={(e) => updateRule(rule.id, 'operator', e.target.value as MatchOperator)}
            >
              <option value={MatchOperator.EQUALS}>Equals</option>
              <option value={MatchOperator.IS_CONTAINED_IN}>Is Contained In (T1 in T2)</option>
              <option value={MatchOperator.CONTAINS}>Contains (T1 holds T2)</option>
              <option value={MatchOperator.STARTS_WITH}>Starts With</option>
              <option value={MatchOperator.ENDS_WITH}>Ends With</option>
            </select>
          </div>

          <div className="flex-1 w-full">
            <label className="block text-xs font-medium text-gray-500 mb-1">Table 2 Column</label>
            <select
              className="w-full border-gray-300 rounded-md shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
              value={rule.col2}
              onChange={(e) => updateRule(rule.id, 'col2', e.target.value)}
            >
              {cols2.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <button
            onClick={() => removeRule(rule.id)}
            className="text-red-500 hover:bg-red-50 p-2 rounded-md transition-colors mt-4 md:mt-0"
            title="Remove Rule"
          >
            <Trash2 size={20} />
          </button>
        </div>
      ))}

      <button
        onClick={addRule}
        className="flex items-center gap-2 text-blue-600 font-medium hover:bg-blue-50 px-4 py-2 rounded-lg transition-colors"
      >
        <Plus size={18} />
        Add Condition
      </button>
    </div>
  );
};