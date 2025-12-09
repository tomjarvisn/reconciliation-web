import React, { useState } from 'react';
import { Upload, ArrowRight, Save, RotateCcw, Download, Wand2, Trash2 } from 'lucide-react';
import { parseFile, exportToExcel } from './services/fileService';
import { generateUniqueIds, removeCommonDuplicates, runMatchingProcess } from './services/matchingLogic';
import { Dataset, AppStep, MatchRule, MatchOperator, MatchResult } from './types';
import { StepIndicator } from './components/StepIndicator';
import { TablePreview } from './components/TablePreview';
import { RuleBuilder } from './components/RuleBuilder';

export default function App() {
  const [step, setStep] = useState<AppStep>(AppStep.UPLOAD);
  const [isLoading, setIsLoading] = useState(false);
  
  // Data State
  const [table1, setTable1] = useState<Dataset>({ name: 'Table 1', data: [], columns: [], idColumn: null });
  const [table2, setTable2] = useState<Dataset>({ name: 'Table 2', data: [], columns: [], idColumn: null });
  
  // Rules State
  const [rules, setRules] = useState<MatchRule[]>([]);
  
  // Result State
  const [results, setResults] = useState<MatchResult | null>(null);

  // Handlers
  const handleFileUpload = async (file: File, isTable1: boolean) => {
    setIsLoading(true);
    try {
      const { data, columns } = await parseFile(file);
      const dataset = { name: file.name, data, columns, idColumn: null };
      if (isTable1) setTable1(dataset);
      else setTable2(dataset);
    } catch (err) {
      alert("Error parsing file. Ensure it is a valid Excel or CSV.");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleIdSelection = (isTable1: boolean, col: string) => {
    if (col === '__GENERATE__') {
      const updater = isTable1 ? setTable1 : setTable2;
      const current = isTable1 ? table1 : table2;
      const newData = generateUniqueIds(current.data);
      updater({
        ...current,
        data: newData,
        columns: ['_auto_id', ...current.columns],
        idColumn: '_auto_id'
      });
    } else {
      const updater = isTable1 ? setTable1 : setTable2;
      const current = isTable1 ? table1 : table2;
      updater({ ...current, idColumn: col });
    }
  };

  const handleCleaning = () => {
    const { t1, t2, removedCount } = removeCommonDuplicates(table1.data, table2.data);
    setTable1({ ...table1, data: t1 });
    setTable2({ ...table2, data: t2 });
    alert(`Cleanup Complete: Removed ${removedCount} identical rows found across both tables.`);
    setStep(AppStep.RULES);
  };

  const executeMatching = () => {
    if (rules.length === 0) {
      alert("Please define at least one matching rule.");
      return;
    }
    setIsLoading(true);
    // Tiny timeout to let UI show loading state
    setTimeout(() => {
      try {
        const result = runMatchingProcess(table1, table2, rules);
        setResults(result);
        setStep(AppStep.RESULTS);
      } catch (e: any) {
        alert(e.message);
      } finally {
        setIsLoading(false);
      }
    }, 100);
  };

  const downloadResults = () => {
    if (!results) return;
    exportToExcel(results.t1Data, `matched_${table1.name || 'table1'}.xlsx`);
    exportToExcel(results.t2Data, `matched_${table2.name || 'table2'}.xlsx`);
  };

  const resetApp = () => {
    if (confirm("Are you sure? All current progress will be lost.")) {
      window.location.reload();
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 text-white p-1.5 rounded-lg">
              <RotateCcw size={20} className="transform rotate-90" />
            </div>
            <h1 className="text-xl font-bold text-slate-800">ExcelMatcher Pro</h1>
          </div>
          <button onClick={resetApp} className="text-sm text-gray-500 hover:text-red-500 transition-colors">
            Reset
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <StepIndicator currentStep={step} />

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 md:p-8 min-h-[500px]">
          
          {/* STEP 0: UPLOAD */}
          {step === AppStep.UPLOAD && (
            <div className="space-y-8 animate-fade-in">
              <div className="text-center space-y-2">
                <h2 className="text-2xl font-bold text-slate-800">Upload Datasets</h2>
                <p className="text-slate-500">Select two Excel or CSV files to compare.</p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {[
                  { label: "Dataset A", isT1: true, data: table1 },
                  { label: "Dataset B", isT1: false, data: table2 }
                ].map((item) => (
                  <div key={item.label} className="space-y-4">
                    <div className="flex justify-between items-center">
                      <h3 className="font-semibold text-lg">{item.label}</h3>
                      {item.data.data.length > 0 && (
                        <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
                          {item.data.data.length} rows loaded
                        </span>
                      )}
                    </div>
                    
                    {item.data.data.length === 0 ? (
                      <label className="border-2 border-dashed border-gray-300 rounded-xl h-64 flex flex-col items-center justify-center cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-all group">
                        <Upload className="text-gray-400 group-hover:text-blue-500 mb-4" size={48} />
                        <span className="text-gray-600 font-medium group-hover:text-blue-600">Click to upload file</span>
                        <span className="text-xs text-gray-400 mt-2">.xlsx, .xls, .csv</span>
                        <input 
                          type="file" 
                          className="hidden" 
                          accept=".xlsx,.xls,.csv" 
                          onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0], item.isT1)}
                        />
                      </label>
                    ) : (
                      <TablePreview 
                        data={item.data.data} 
                        columns={item.data.columns} 
                        title={item.data.name} 
                        maxHeight="max-h-64"
                      />
                    )}
                  </div>
                ))}
              </div>

              <div className="flex justify-end pt-6">
                <button
                  disabled={table1.data.length === 0 || table2.data.length === 0}
                  onClick={() => setStep(AppStep.ID_SELECTION)}
                  className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white px-6 py-3 rounded-lg font-medium flex items-center gap-2 transition-colors"
                >
                  Next: Select IDs <ArrowRight size={18} />
                </button>
              </div>
            </div>
          )}

          {/* STEP 1: ID SELECTION */}
          {step === AppStep.ID_SELECTION && (
            <div className="space-y-6 max-w-3xl mx-auto">
              <div className="text-center space-y-2 mb-8">
                <h2 className="text-2xl font-bold text-slate-800">Identify Rows</h2>
                <p className="text-slate-500">Select a unique ID column for each table or generate one automatically.</p>
              </div>

              <div className="grid gap-6">
                {[
                  { d: table1, set: (c: string) => handleIdSelection(true, c) },
                  { d: table2, set: (c: string) => handleIdSelection(false, c) }
                ].map((t, idx) => (
                  <div key={idx} className="bg-slate-50 p-6 rounded-lg border">
                    <h3 className="font-semibold mb-4 text-lg">{t.d.name}</h3>
                    <div className="flex flex-col sm:flex-row gap-4">
                      <select 
                        className="flex-1 border-gray-300 rounded-lg shadow-sm focus:border-blue-500 focus:ring-blue-500 p-2.5 border"
                        value={t.d.idColumn || ''}
                        onChange={(e) => t.set(e.target.value)}
                      >
                        <option value="" disabled>Select Unique ID Column</option>
                        {t.d.columns.map(col => (
                          <option key={col} value={col}>{col}</option>
                        ))}
                      </select>
                      
                      <div className="flex items-center text-sm text-gray-500">OR</div>

                      <button 
                        onClick={() => t.set('__GENERATE__')}
                        className="flex items-center justify-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 text-gray-700 font-medium transition-colors sm:w-auto w-full"
                      >
                        <Wand2 size={16} /> Generate ID
                      </button>
                    </div>
                    {t.d.idColumn && (
                      <div className="mt-4">
                         <p className="text-xs font-semibold text-gray-500 mb-2 uppercase">Preview ID Column</p>
                         <div className="bg-white border rounded p-2 max-h-24 overflow-y-auto text-sm text-gray-600">
                           {t.d.data.slice(0, 5).map((r, i) => (
                             <div key={i} className="truncate">{String(r[t.d.idColumn!] || '')}</div>
                           ))}
                         </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex justify-end pt-6">
                <button
                  disabled={!table1.idColumn || !table2.idColumn}
                  onClick={() => setStep(AppStep.CLEANING)}
                  className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white px-6 py-3 rounded-lg font-medium flex items-center gap-2"
                >
                  Next: Cleaning <ArrowRight size={18} />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: CLEANING */}
          {step === AppStep.CLEANING && (
            <div className="space-y-8 max-w-3xl mx-auto text-center">
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-slate-800">Data Cleaning</h2>
                <p className="text-slate-500">Optionally remove rows that are exact duplicates across both files.</p>
              </div>

              <div className="bg-orange-50 border border-orange-200 rounded-xl p-8">
                <Trash2 className="mx-auto text-orange-500 mb-4" size={48} />
                <h3 className="text-lg font-semibold text-orange-900 mb-2">Remove Exact Duplicates</h3>
                <p className="text-orange-800 mb-6 max-w-md mx-auto">
                  This will scan both tables and remove any rows where <strong>all values</strong> are identical in both files. This helps eliminate redundant data before matching.
                </p>
                <button
                  onClick={handleCleaning}
                  className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-3 rounded-lg font-medium inline-flex items-center gap-2 shadow-sm"
                >
                  <Trash2 size={18} /> Run Cleaner
                </button>
              </div>

              <div className="flex justify-between pt-6 border-t">
                 <button
                  onClick={() => setStep(AppStep.ID_SELECTION)}
                  className="text-gray-500 hover:text-gray-800 font-medium"
                >
                  Back
                </button>
                <button
                  onClick={() => setStep(AppStep.RULES)}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium flex items-center gap-2"
                >
                  Skip & Continue <ArrowRight size={18} />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: RULES */}
          {step === AppStep.RULES && (
            <div className="space-y-6">
               <div className="text-center space-y-2 mb-4">
                <h2 className="text-2xl font-bold text-slate-800">Define Matching Rules</h2>
                <p className="text-slate-500">Configure how rows from Table 1 should match with Table 2.</p>
              </div>

              <RuleBuilder 
                rules={rules} 
                setRules={setRules} 
                cols1={table1.columns} 
                cols2={table2.columns} 
              />

              <div className="bg-gray-50 p-4 rounded-lg mt-8">
                <h4 className="font-semibold text-gray-700 mb-2">Active Rules Preview:</h4>
                {rules.length === 0 ? (
                  <p className="text-gray-400 italic text-sm">No rules defined yet.</p>
                ) : (
                  <ul className="list-disc pl-5 space-y-1 text-sm text-gray-600">
                    {rules.map(r => (
                      <li key={r.id}>
                        Match where <span className="font-mono text-blue-600 bg-blue-50 px-1 rounded">{table1.name}.[{r.col1}]</span>
                        <span className="font-bold px-2">{r.operator.replace(/_/g, ' ')}</span>
                        <span className="font-mono text-green-600 bg-green-50 px-1 rounded">{table2.name}.[{r.col2}]</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex justify-between pt-6 border-t">
                 <button
                  onClick={() => setStep(AppStep.CLEANING)}
                  className="text-gray-500 hover:text-gray-800 font-medium"
                >
                  Back
                </button>
                <button
                  onClick={executeMatching}
                  disabled={isLoading || rules.length === 0}
                  className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-8 py-3 rounded-lg font-medium flex items-center gap-2 shadow-lg hover:shadow-xl transition-all"
                >
                  {isLoading ? 'Processing...' : 'Run Matching Process'} <Wand2 size={18} />
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: RESULTS */}
          {step === AppStep.RESULTS && results && (
            <div className="space-y-8 animate-fade-in">
              <div className="text-center space-y-2">
                <h2 className="text-2xl font-bold text-slate-800">Matching Results</h2>
                <p className="text-slate-500">Review the output and download your files.</p>
              </div>

              {/* Stats Cards */}
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 text-center">
                  <div className="text-3xl font-bold text-blue-600">{results.metrics.totalRows}</div>
                  <div className="text-xs uppercase tracking-wider text-blue-400 font-semibold mt-1">Total Rows Checked</div>
                </div>
                <div className="bg-green-50 p-4 rounded-xl border border-green-100 text-center">
                  <div className="text-3xl font-bold text-green-600">{results.metrics.matchedRows}</div>
                  <div className="text-xs uppercase tracking-wider text-green-400 font-semibold mt-1">Matches Found</div>
                </div>
                <div className="bg-red-50 p-4 rounded-xl border border-red-100 text-center">
                  <div className="text-3xl font-bold text-red-600">{results.metrics.unmatchedRows}</div>
                  <div className="text-xs uppercase tracking-wider text-red-400 font-semibold mt-1">Unmatched</div>
                </div>
              </div>

              {/* Previews */}
              <div className="space-y-6">
                 <TablePreview 
                    data={results.t1Data} 
                    columns={['match', 'matched_id', ...table1.columns]} 
                    title={`${table1.name} (Processed)`}
                    highlightColumn="match"
                  />
                  
                  <div className="flex justify-center text-gray-400">
                    <ArrowRight className="transform rotate-90" size={24} />
                  </div>

                  <TablePreview 
                    data={results.t2Data} 
                    columns={['match', 'matched_id', ...table2.columns]} 
                    title={`${table2.name} (Processed)`}
                    highlightColumn="match"
                  />
              </div>

              <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg flex gap-3 text-sm text-yellow-800">
                <Save className="shrink-0" />
                <p>
                  Two columns have been added to your datasets: <strong>match</strong> (True/False) and <strong>matched_id</strong> (The ID of the corresponding row in the other table).
                </p>
              </div>

              <div className="flex justify-between pt-6 border-t">
                 <button
                  onClick={() => setStep(AppStep.RULES)}
                  className="text-gray-500 hover:text-gray-800 font-medium"
                >
                  Adjust Rules
                </button>
                <button
                  onClick={downloadResults}
                  className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 rounded-lg font-medium flex items-center gap-2 shadow-lg"
                >
                  Download Modified Tables <Download size={18} />
                </button>
              </div>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}