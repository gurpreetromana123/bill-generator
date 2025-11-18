import React, { useState, useRef } from "react";

// Single-file React component for a simple billing website
// - Tailwind CSS classes used for styling
// - Uses html2canvas + jspdf for PDF export (install via npm/yarn)
// - Default menu provided; user can change quantities and add custom items

export default function BillingApp() {
  const defaultMenu = {
    pizza: 40,
    pasta: 50,
    burger: 60,
    salad: 70,
    coffee: 80,
  };

  const [menu, setMenu] = useState(defaultMenu);
  const [cart, setCart] = useState([]);
  const [customName, setCustomName] = useState("");
  const [customPrice, setCustomPrice] = useState(0);
  const [taxPercent, setTaxPercent] = useState(0);
  const [discountPercent, setDiscountPercent] = useState(0);
  const billRef = useRef(null);

  function addToCart(itemName, rate, qty = 1) {
    if (!itemName || rate <= 0 || qty <= 0) return;
    setCart((c) => {
      const copy = [...c];
      const idx = copy.findIndex((x) => x.name === itemName);
      if (idx >= 0) {
        copy[idx].qty += qty;
        copy[idx].total = copy[idx].qty * copy[idx].rate;
      } else {
        copy.push({ name: itemName, rate: Number(rate), qty: Number(qty), total: Number(rate) * Number(qty) });
      }
      return copy;
    });
  }

  function removeItem(name) {
    setCart((c) => c.filter((i) => i.name !== name));
  }

  function updateQty(name, qty) {
    setCart((c) => {
      const copy = c.map((it) => (it.name === name ? { ...it, qty: Number(qty), total: Number(qty) * it.rate } : it));
      return copy;
    });
  }

  function addCustomItem() {
    if (!customName || customPrice <= 0) return;
    addToCart(customName, Number(customPrice), 1);
    setCustomName("");
    setCustomPrice(0);
  }

  function subtotal() {
    return cart.reduce((s, it) => s + Number(it.total || 0), 0);
  }

  function taxAmount() {
    return (subtotal() * Number(taxPercent || 0)) / 100;
  }

  function discountAmount() {
    return (subtotal() * Number(discountPercent || 0)) / 100;
  }

  function grandTotal() {
    return subtotal() + taxAmount() - discountAmount();
  }

  async function downloadPDF() {
    // Note: html2canvas and jspdf should be installed in the project.
    // npm i html2canvas jspdf
    const element = billRef.current;
    if (!element) return;
    const html2canvas = (await import("html2canvas")).default;
    const jsPDF = (await import("jspdf")).jsPDF;

    const canvas = await html2canvas(element, { scale: 2 });
    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF({ unit: "pt", format: "a4" });
    const imgProps = pdf.getImageProperties(imgData);
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
    pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
    pdf.save(`bill_${new Date().toISOString().slice(0,19).replace(/[:T]/g,'-')}.pdf`);
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        <header className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">ROMANA — Web Bill Generator</h1>
          <div className="text-sm text-gray-600">Simple & fast billing for your restaurant</div>
        </header>

        <main className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Menu & add item */}
          <section className="p-4 bg-white rounded-lg shadow">
            <h2 className="text-lg font-semibold mb-3">Menu</h2>
            <div className="space-y-2">
              {Object.entries(menu).map(([name, rate]) => (
                <div key={name} className="flex items-center justify-between">
                  <div className="capitalize">{name}</div>
                  <div className="flex items-center gap-2">
                    <div>Rs {rate}</div>
                    <button
                      onClick={() => addToCart(name, rate, 1)}
                      className="px-2 py-1 bg-blue-600 text-white rounded text-sm"
                    >
                      Add
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <hr className="my-4" />
            <h3 className="font-medium">Add custom item</h3>
            <div className="mt-2 space-y-2">
              <input
                placeholder="Item name"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                className="w-full border px-2 py-1 rounded"
              />
              <input
                placeholder="Price (Rs)"
                type="number"
                value={customPrice}
                onChange={(e) => setCustomPrice(e.target.value)}
                className="w-full border px-2 py-1 rounded"
              />
              <button onClick={addCustomItem} className="w-full bg-green-600 text-white py-2 rounded">
                Add to Cart
              </button>
            </div>

            <hr className="my-4" />
            <div>
              <label className="block text-sm">Tax %</label>
              <input type="number" value={taxPercent} onChange={(e) => setTaxPercent(e.target.value)} className="w-24 border px-2 py-1 rounded" />
            </div>
            <div className="mt-2">
              <label className="block text-sm">Discount %</label>
              <input type="number" value={discountPercent} onChange={(e) => setDiscountPercent(e.target.value)} className="w-24 border px-2 py-1 rounded" />
            </div>
          </section>

          {/* Cart */}
          <section className="md:col-span-2 p-4 bg-white rounded-lg shadow">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold">Cart</h2>
              <div className="text-sm text-gray-500">Items: {cart.length}</div>
            </div>

            {cart.length === 0 ? (
              <div className="text-gray-500">Cart is empty. Add items from the menu.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full table-auto">
                  <thead>
                    <tr className="text-left">
                      <th className="pb-2">Item</th>
                      <th className="pb-2">Rate</th>
                      <th className="pb-2">Qty</th>
                      <th className="pb-2">Total</th>
                      <th className="pb-2">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cart.map((it) => (
                      <tr key={it.name} className="border-t">
                        <td className="py-2 capitalize">{it.name}</td>
                        <td className="py-2">Rs {it.rate}</td>
                        <td className="py-2">
                          <input type="number" value={it.qty} min={1} onChange={(e) => updateQty(it.name, e.target.value)} className="w-20 border px-1 py-1 rounded" />
                        </td>
                        <td className="py-2">Rs {it.total}</td>
                        <td className="py-2">
                          <button onClick={() => removeItem(it.name)} className="px-2 py-1 bg-red-500 text-white rounded text-sm">Remove</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="mt-4 flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
              <div className="text-sm text-gray-600">
                <div>Subtotal: Rs {subtotal()}</div>
                <div>Tax: Rs {taxAmount().toFixed(2)}</div>
                <div>Discount: -Rs {discountAmount().toFixed(2)}</div>
                <div className="font-semibold mt-2">Grand Total: Rs {grandTotal().toFixed(2)}</div>
              </div>

              <div className="flex gap-2">
                <button onClick={() => window.print()} className="px-4 py-2 bg-indigo-600 text-white rounded">Print</button>
                <button onClick={downloadPDF} className="px-4 py-2 bg-gray-800 text-white rounded">Download PDF</button>
                <button onClick={() => { setCart([]); setTaxPercent(0); setDiscountPercent(0); }} className="px-4 py-2 bg-red-600 text-white rounded">Clear</button>
              </div>
            </div>

            {/* Bill preview (this will be exported to PDF) */}
            <div className="mt-6 p-4 border rounded bg-white" ref={billRef}>
              <div className="text-center">
                <h3 className="text-xl font-bold">ROMANA Restaurant</h3>
                <div className="text-sm text-gray-600">Bill / Receipt</div>
                <div className="text-xs text-gray-500">{new Date().toLocaleString()}</div>
              </div>

              <table className="w-full mt-4 table-auto text-sm">
                <thead>
                  <tr>
                    <th className="text-left">Item</th>
                    <th className="text-left">Qty</th>
                    <th className="text-left">Rate</th>
                    <th className="text-left">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {cart.map((it) => (
                    <tr key={it.name}>
                      <td className="py-1 capitalize">{it.name}</td>
                      <td className="py-1">{it.qty}</td>
                      <td className="py-1">Rs {it.rate}</td>
                      <td className="py-1">Rs {it.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="mt-4 text-right text-sm">
                <div>Subtotal: Rs {subtotal()}</div>
                <div>Tax ({taxPercent}%): Rs {taxAmount().toFixed(2)}</div>
                <div>Discount ({discountPercent}%): -Rs {discountAmount().toFixed(2)}</div>
                <div className="font-bold mt-2">Grand Total: Rs {grandTotal().toFixed(2)}</div>
              </div>

              <p className="text-xs text-center text-gray-500 mt-4">Thank you! Please visit again.</p>
            </div>
          </section>
        </main>

        <footer className="mt-6 text-center text-xs text-gray-500">Made with ❤️ for ROMANA restaurant</footer>
      </div>
    </div>
  );
}
