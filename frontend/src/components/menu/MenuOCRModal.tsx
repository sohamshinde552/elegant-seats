import React, { useState } from 'react';
import { scanMenuOCR, bulkImportOCRItems, OCRExtractedItem } from '../../api/menu';

interface MenuOCRModalProps {
  onClose: () => void;
  onImportComplete: () => void;
}

export const MenuOCRModal: React.FC<MenuOCRModalProps> = ({ onClose, onImportComplete }) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Extracted items list
  const [extractedItems, setExtractedItems] = useState<OCRExtractedItem[]>([]);
  const [rawText, setRawText] = useState<string | null>(null);
  const [step, setStep] = useState<'upload' | 'review'>('upload');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setError(null);
      const url = URL.createObjectURL(file);
      setImagePreview(url);
    }
  };

  const handleStartOCR = async () => {
    if (!selectedFile) return;
    setIsScanning(true);
    setError(null);

    try {
      const result = await scanMenuOCR(selectedFile);
      setExtractedItems(result.items);
      setRawText(result.raw_text);
      setStep('review');
    } catch (err: any) {
      setError(err.message || 'Failed to scan menu image.');
    } finally {
      setIsScanning(false);
    }
  };

  const handleUpdateItem = (index: number, field: keyof OCRExtractedItem, value: any) => {
    setExtractedItems((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const handleRemoveItem = (index: number) => {
    setExtractedItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddItem = () => {
    setExtractedItems((prev) => [
      ...prev,
      {
        category: 'General',
        name: 'New Item',
        price_paise: 20000,
        is_veg: true,
        is_available: true,
      },
    ]);
  };

  const handleCommitImport = async () => {
    if (extractedItems.length === 0) {
      setError('No items to import.');
      return;
    }

    setIsImporting(true);
    setError(null);

    try {
      await bulkImportOCRItems(
        extractedItems.map((it) => ({
          category_name: it.category.trim() || 'General',
          name: it.name.trim(),
          price_paise: Number(it.price_paise),
          is_veg: it.is_veg,
          is_available: it.is_available,
        }))
      );
      onImportComplete();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to import menu items.');
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-charcoal-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="bg-stone-900 border border-stone-800 rounded-3xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-stone-800 flex items-center justify-between bg-charcoal-900/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gold-600/15 border border-gold-500/30 flex items-center justify-center text-gold-400 text-lg">
              📷
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-cream-100 font-sans">
                Menu OCR Scanner & Bulk Importer
              </h2>
              <p className="text-xs text-stone-400">
                Photograph or upload your physical menu to parse dishes, categories & prices
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-stone-400 hover:text-white p-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-xl font-bold rounded-xl hover:bg-stone-800 transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
          {error && (
            <div className="p-3.5 rounded-2xl bg-tableBill/20 border border-tableBill/40 text-red-200 text-xs font-semibold">
              {error}
            </div>
          )}

          {step === 'upload' ? (
            <div className="space-y-4">
              {/* Dropzone */}
              <label className="border-2 border-dashed border-stone-700 hover:border-gold-500 rounded-3xl p-6 sm:p-10 flex flex-col items-center justify-center cursor-pointer transition-colors bg-charcoal-900/40">
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  className="hidden"
                />
                {imagePreview ? (
                  <div className="flex flex-col items-center gap-3">
                    <img
                      src={imagePreview}
                      alt="Menu Preview"
                      className="max-h-60 rounded-xl border border-stone-700 object-contain shadow-md"
                    />
                    <span className="text-xs text-gold-400 font-bold underline">
                      Change Photo or Image
                    </span>
                  </div>
                ) : (
                  <div className="text-center space-y-3">
                    <div className="w-16 h-16 rounded-2xl bg-stone-800 border border-stone-700 flex items-center justify-center text-3xl mx-auto text-gold-400">
                      📸
                    </div>
                    <div>
                      <span className="text-sm font-bold text-cream-100 block">
                        Tap to Photograph Menu or Choose File
                      </span>
                      <span className="text-xs text-stone-500 mt-1 block">
                        Supports JPEG, PNG, WebP up to 10MB
                      </span>
                    </div>
                  </div>
                )}
              </label>

              {/* Tips for high precision */}
              <div className="p-4 rounded-2xl bg-stone-850/60 border border-stone-800 text-xs text-stone-400 space-y-1.5">
                <span className="font-bold text-cream-200 block uppercase tracking-wider text-[10px]">
                  💡 Tips for maximum OCR precision:
                </span>
                <p>• Ensure good lighting and hold phone parallel to the menu card.</p>
                <p>• Clear prices (e.g. 250, Rs 320, ₹180) are automatically detected and converted into paise.</p>
                <p>• You can review, edit names, prices, and categories before saving.</p>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={handleStartOCR}
                  disabled={!selectedFile || isScanning}
                  className="w-full sm:w-auto px-8 py-3 bg-gold-600 hover:bg-gold-500 disabled:opacity-40 text-charcoal-950 font-bold text-sm rounded-xl min-h-[44px] shadow-lg shadow-gold-600/20 transition-all font-sans"
                >
                  {isScanning ? 'Extracting Text & Prices...' : 'Run Menu OCR ➔'}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-cream-100">
                    Review Extracted Dishes ({extractedItems.length} found)
                  </h3>
                  <p className="text-[11px] text-stone-400">
                    Verify or adjust names, categories, and prices before writing to the database.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="px-3 py-1.5 bg-stone-800 hover:bg-stone-750 text-stone-200 rounded-xl text-xs font-semibold border border-stone-700 min-h-[38px]"
                  >
                    + Add Dish
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep('upload')}
                    className="px-3 py-1.5 bg-stone-800 text-stone-400 hover:text-white rounded-xl text-xs font-semibold min-h-[38px]"
                  >
                    Rescan
                  </button>
                </div>
              </div>

              {/* Items Table / Form */}
              <div className="space-y-2.5 max-h-[50vh] overflow-y-auto pr-1">
                {extractedItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-charcoal-900 border border-stone-800 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center gap-3 justify-between"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 flex-1 w-full">
                      {/* Category */}
                      <div className="sm:col-span-3">
                        <label className="block text-[10px] text-stone-500 mb-0.5">Category</label>
                        <input
                          type="text"
                          value={item.category}
                          onChange={(e) => handleUpdateItem(idx, 'category', e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-stone-950 border border-stone-700 rounded-lg text-cream-100 text-xs min-h-[36px]"
                        />
                      </div>

                      {/* Name */}
                      <div className="sm:col-span-5">
                        <label className="block text-[10px] text-stone-500 mb-0.5">Dish Name</label>
                        <input
                          type="text"
                          value={item.name}
                          onChange={(e) => handleUpdateItem(idx, 'name', e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-stone-950 border border-stone-700 rounded-lg text-cream-100 text-xs font-semibold min-h-[36px]"
                        />
                      </div>

                      {/* Price in Rupees */}
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] text-stone-500 mb-0.5">Price (₹)</label>
                        <input
                          type="number"
                          step="0.5"
                          value={item.price_paise / 100}
                          onChange={(e) =>
                            handleUpdateItem(idx, 'price_paise', Math.round(Number(e.target.value) * 100))
                          }
                          className="w-full px-2 py-1.5 bg-stone-950 border border-stone-700 rounded-lg text-gold-400 font-bold text-xs min-h-[36px]"
                        />
                      </div>

                      {/* Veg Toggle */}
                      <div className="sm:col-span-2 flex items-center pt-3">
                        <button
                          type="button"
                          onClick={() => handleUpdateItem(idx, 'is_veg', !item.is_veg)}
                          className={`w-full py-1 px-2 rounded-lg text-[11px] font-bold border transition-colors ${
                            item.is_veg
                              ? 'bg-olive-600/20 border-olive-500/40 text-olive-300'
                              : 'bg-red-950/30 border-red-800/40 text-red-300'
                          }`}
                        >
                          {item.is_veg ? '🌱 Veg' : '🍗 Non-Veg'}
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveItem(idx)}
                      className="p-1.5 text-stone-500 hover:text-red-400 self-end sm:self-center"
                      title="Remove item"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>

              {/* Raw OCR text toggle */}
              {rawText && (
                <details className="text-xs text-stone-500 bg-stone-950/40 p-2.5 rounded-xl border border-stone-800">
                  <summary className="cursor-pointer font-bold select-none text-stone-400">
                    View Raw OCR Extracted Text
                  </summary>
                  <pre className="mt-2 whitespace-pre-wrap font-mono text-[10px] text-stone-400 max-h-32 overflow-y-auto">
                    {rawText}
                  </pre>
                </details>
              )}

              {/* Actions */}
              <div className="flex items-center justify-between pt-3 border-t border-stone-800">
                <button
                  type="button"
                  onClick={() => setStep('upload')}
                  className="px-4 py-2 bg-stone-800 text-stone-300 rounded-xl text-xs font-semibold min-h-[44px]"
                >
                  ← Back to Upload
                </button>

                <button
                  type="button"
                  onClick={handleCommitImport}
                  disabled={isImporting || extractedItems.length === 0}
                  className="px-8 py-2.5 bg-gold-600 hover:bg-gold-500 disabled:opacity-50 text-charcoal-950 font-bold text-sm rounded-xl min-h-[44px] shadow-lg shadow-gold-600/20 font-sans transition-all"
                >
                  {isImporting ? 'Saving to Database...' : `Import ${extractedItems.length} Dishes ➔`}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
