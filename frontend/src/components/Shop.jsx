import React, { useEffect, useState } from 'react';
import { productApi, orderApi } from '../services/api';
import { redirectToPayment } from '../services/lineMyShop';

const PRODUCT_EMOJIS = ['👕', '📚', '📌', '🎓', '🧢', '🏛️', '📐', '✏️'];

function CartSheet({ cart, products, onUpdateQty, onOrder, loading, onClose }) {
  const total = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 400 }}
      />
      {/* Sheet */}
      <div style={{
        position: 'fixed',
        bottom: 0, left: 0, right: 0,
        background: 'white',
        borderRadius: '16px 16px 0 0',
        zIndex: 401,
        maxHeight: '80vh',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 -4px 20px rgba(0,0,0,0.15)',
      }}>
        <div style={{ padding: '12px 20px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
          <span style={{ fontWeight: 700, fontSize: 17 }}>🛒 ตะกร้าสินค้า</span>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: '#6b7280' }}>✕</button>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: '0 20px' }}>
          <ul className="order-items" style={{ marginTop: 8 }}>
            {cart.map(item => (
              <li key={item.productId} className="order-item" style={{ flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', width: '100%' }}>
                  <span style={{ flex: 1, fontWeight: 600, fontSize: 14 }}>{item.name}</span>
                  <span style={{ marginLeft: 12, fontWeight: 700, color: '#1a365d' }}>฿{(item.price * item.quantity).toLocaleString()}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 0, border: '1px solid #e5e7eb', borderRadius: 8, overflow: 'hidden' }}>
                    <button
                      style={{ padding: '6px 14px', background: '#f9fafb', border: 'none', cursor: 'pointer', fontSize: 16, fontWeight: 700 }}
                      onClick={() => onUpdateQty(item.productId, item.quantity - 1)}
                    >−</button>
                    <span style={{ padding: '6px 12px', fontWeight: 700, minWidth: 32, textAlign: 'center', fontSize: 15 }}>{item.quantity}</span>
                    <button
                      style={{ padding: '6px 14px', background: '#f9fafb', border: 'none', cursor: 'pointer', fontSize: 16, fontWeight: 700 }}
                      onClick={() => onUpdateQty(item.productId, item.quantity + 1)}
                      disabled={item.quantity >= item.stock}
                    >+</button>
                  </div>
                  <button
                    onClick={() => onUpdateQty(item.productId, 0)}
                    style={{ background: '#fee2e2', color: '#991b1b', border: 'none', borderRadius: 6, padding: '6px 12px', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}
                  >ลบ</button>
                  <span style={{ fontSize: 12, color: '#6b7280', marginLeft: 'auto' }}>฿{item.price.toLocaleString()} / ชิ้น</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div style={{ padding: '16px 20px', borderTop: '1px solid #e5e7eb', flexShrink: 0, paddingBottom: 'calc(16px + env(safe-area-inset-bottom, 0px))' }}>
          <div className="order-total" style={{ marginBottom: 12 }}>
            <span>ยอดรวมทั้งหมด</span>
            <span style={{ color: '#1a365d' }}>฿{total.toLocaleString()}</span>
          </div>
          <button
            className="btn btn-accent btn-block btn-lg"
            onClick={onOrder}
            disabled={loading}
          >
            {loading ? <><span className="spinner" /> กำลังสั่งซื้อ...</> : '💳 ชำระเงิน'}
          </button>
        </div>
      </div>
    </>
  );
}

export default function Shop() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  const [orderLoading, setOrderLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showCart, setShowCart] = useState(false);

  useEffect(() => {
    productApi.getAll()
      .then(r => setProducts(r.products))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const addToCart = (product) => {
    setCart(c => {
      const existing = c.find(i => i.productId === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return c;
        return c.map(i => i.productId === product.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...c, { productId: product.id, name: product.name, price: product.price, quantity: 1, stock: product.stock }];
    });
  };

  const updateQty = (productId, qty) => {
    if (qty <= 0) setCart(c => c.filter(i => i.productId !== productId));
    else setCart(c => c.map(i => i.productId === productId ? { ...i, quantity: qty } : i));
  };

  const cartTotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);

  const handleOrder = async () => {
    if (!cart.length) return;
    setOrderLoading(true);
    setError('');
    try {
      const items = cart.map(i => ({ productId: i.productId, quantity: i.quantity }));
      const result = await orderApi.create(items);
      setSuccess(`สั่งซื้อสำเร็จ! Order: ${result.order?.orderRef}`);
      setCart([]);
      setShowCart(false);
      if (result.paymentUrl) setTimeout(() => redirectToPayment(result.paymentUrl), 1500);
    } catch (err) {
      setError(err.message);
      setShowCart(false);
    } finally {
      setOrderLoading(false);
    }
  };

  if (loading) return <div className="loading-page"><div className="loading-spinner" /><span>Loading products...</span></div>;

  return (
    <div style={{ paddingBottom: cartCount > 0 ? 80 : 0 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h1 className="page-title" style={{ marginBottom: 0 }}>🛒 ร้านค้า</h1>
        <span style={{ fontSize: 13, color: '#6b7280' }}>{products.length} รายการ</span>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="product-grid">
        {products.map((product, idx) => {
          const inCart = cart.find(i => i.productId === product.id);
          return (
            <div key={product.id} className="product-card">
              <div className="product-img">{PRODUCT_EMOJIS[idx % PRODUCT_EMOJIS.length]}</div>
              <div className="product-body">
                <div className="product-name">{product.name}</div>
                <div className="product-sku">SKU: {product.sku}</div>
                <div className="product-price">฿{product.price?.toLocaleString()}</div>
                <div className="product-stock">
                  {product.outOfStock
                    ? <span className="stock-out">✗ สินค้าหมด</span>
                    : product.lowStock
                    ? <span className="stock-low">⚠ ใกล้หมด ({product.stock})</span>
                    : <span className="stock-ok">✓ มีสินค้า</span>
                  }
                </div>

                {inCart ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 0, border: '1px solid #e5e7eb', borderRadius: 8, overflow: 'hidden', flex: 1 }}>
                      <button
                        style={{ padding: '6px 12px', background: '#f9fafb', border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: 16 }}
                        onClick={() => updateQty(product.id, inCart.quantity - 1)}
                      >−</button>
                      <span style={{ flex: 1, textAlign: 'center', fontWeight: 700, fontSize: 15 }}>{inCart.quantity}</span>
                      <button
                        style={{ padding: '6px 12px', background: '#f9fafb', border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: 16 }}
                        onClick={() => updateQty(product.id, inCart.quantity + 1)}
                        disabled={inCart.quantity >= product.stock}
                      >+</button>
                    </div>
                  </div>
                ) : (
                  <button
                    className="btn btn-primary btn-block btn-sm"
                    disabled={product.outOfStock}
                    onClick={() => addToCart(product)}
                  >
                    {product.outOfStock ? 'สินค้าหมด' : '+ เพิ่มใส่ตะกร้า'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Floating cart button */}
      {cartCount > 0 && !showCart && (
        <div style={{
          position: 'fixed',
          bottom: 'calc(var(--bottom-nav-h, 60px) + env(safe-area-inset-bottom, 0px) + 12px)',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 150,
        }}>
          <button
            className="btn btn-accent"
            style={{ boxShadow: '0 4px 16px rgba(0,0,0,0.2)', minWidth: 220 }}
            onClick={() => setShowCart(true)}
          >
            🛒 ตะกร้า ({cartCount} ชิ้น) · ฿{cartTotal.toLocaleString()}
          </button>
        </div>
      )}

      {/* Cart sheet (modal bottom sheet) */}
      {showCart && (
        <CartSheet
          cart={cart}
          onUpdateQty={updateQty}
          onOrder={handleOrder}
          loading={orderLoading}
          onClose={() => setShowCart(false)}
        />
      )}
    </div>
  );
}
