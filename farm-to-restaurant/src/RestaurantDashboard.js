import React, { useState, useEffect } from "react";
import API from "./api";
import "./RestaurantDashboard.css"; 

export default function RestaurantDashboard({ user, onLogout }) {
    
    // Data States
    const [menuItems, setMenuItems] = useState([]);
    const [purchaseOrders, setPurchaseOrders] = useState([]); // Orders where R is Buyer (History)
    const [salesOrders, setSalesOrders] = useState([]);     // Orders where R is Seller (History)
    const [produceMarket, setProduceMarket] = useState([]); // *** NEW STATE: For browsing/buying produce ***
    
    // Error States
    const [menuError, setMenuError] = useState("");
    const [purchaseError, setPurchaseError] = useState("");
    const [salesError, setSalesError] = useState("");
    const [generalError, setGeneralError] = useState(""); // For form/action errors
    const [produceError, setProduceError] = useState("");

    // Form and UI States
    const [form, setForm] = useState({ name: "", price: "", description: "" });
    const [imageFile, setImageFile] = useState(null);
    const [activeTab, setActiveTab] = useState("menu");
    const [editItemId, setEditItemId] = useState(null); // For price/description edit
    const [newPrice, setNewPrice] = useState("");

    // *** NEW STATES for Buying Produce ***
    const [selectedProduce, setSelectedProduce] = useState(null); 
    const [buyQuantity, setBuyQuantity] = useState(1);
    const [successMessage, setSuccessMessage] = useState("");

    
    // --- Helper Functions ---
    const formatRupees = v => v !== undefined && v !== null && !isNaN(Number(v))
        ? "₹" + Number(v).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        : "--";

    const handleInputChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
    const handleImageChange = (e) => setImageFile(e.target.files[0]);

    
    // --- Data Fetching Functions ---

    const fetchMenuItems = async () => {
        try {
            const res = await API.get("/restaurant/menu");
            setMenuItems(res.data);
            setMenuError("");
        } catch (error) {
            console.error("Error loading menu:", error);
            setMenuError("Failed to load current menu items.");
        }
    };
    
    const fetchPurchaseOrders = async () => {
        try {
            // This fetches the Restaurant's history of buying produce
            const res = await API.get("/restaurant/dashboard/purchases"); 
            setPurchaseOrders(res.data);
            setPurchaseError("");
        } catch (error) {
            console.error("Error loading purchase orders:", error);
            setPurchaseError("Failed to load items purchased history.");
        }
    };

    const fetchSalesOrders = async () => {
        try {
            // This fetches the Restaurant's history of selling menu items
            const res = await API.get("/restaurant/dashboard/sales");
            setSalesOrders(res.data);
            setSalesError("");
        } catch (error) {
            console.error("Error loading sales orders:", error);
            setSalesError("Failed to load items sold history.");
        }
    };

    // *** NEW FETCH FUNCTION: To browse produce from farmers ***
    const fetchProduceMarket = async () => {
        try {
            // Use the customer route to view all available produce
            const res = await API.get("/produce"); 
            setProduceMarket(res.data);
            setProduceError("");
        } catch (error) {
            console.error("Error loading produce market:", error);
            setProduceError("Failed to load produce from farmers.");
        }
    };
    
    // --- Effects ---

    useEffect(() => {
        fetchMenuItems();
        fetchPurchaseOrders();
        fetchSalesOrders();
        fetchProduceMarket(); // Fetch market items on load
        // eslint-disable-next-line
    }, []);

    // --- Action Functions ---

    const addMenuItem = async (e) => {
        e.preventDefault();
        // ... (existing addMenuItem logic) ...
        const formData = new FormData();
        formData.append("name", form.name);
        formData.append("price", Number(form.price));
        if (form.description) formData.append("description", form.description);
        if (imageFile) formData.append("image", imageFile);

        try {
            await API.post("/restaurant/menu", formData, { headers: { "Content-Type": "multipart/form-data" } });
            setForm({ name: "", price: "", description: "" });
            setImageFile(null);
            fetchMenuItems();
            setGeneralError("");
            setActiveTab("menu"); 
        } catch (err) {
            setGeneralError(err.response?.data?.message || "Failed to add menu item");
        }
    };
    
    const updateMenuItemPrice = async (itemId) => {
        // ... (existing updateMenuItemPrice logic) ...
        if (!newPrice || isNaN(Number(newPrice)) || Number(newPrice) < 0) return;
        try {
            const data = { price: Number(newPrice) };
            await API.put(`/restaurant/menu/${itemId}`, data);
            fetchMenuItems();
            setEditItemId(null);
            setNewPrice("");
            setGeneralError("");
        } catch (err) {
            setGeneralError(err.response?.data?.message || 'Failed to update price');
        }
    };

    const updateOrderStatus = async (orderId, status, isSale) => {
        // ... (existing updateOrderStatus logic) ...
        try {
            await API.put(`/orders/${orderId}/status`, { status });
            if (isSale) {
                fetchSalesOrders();
            } else {
                fetchPurchaseOrders();
            }
            setGeneralError("");
        } catch (err) {
            setGeneralError(err.response?.data?.message || "Failed to update order status due to server error.");
        }
    };

    // *** NEW ACTION: To place an order for produce ***
    const handleBuyProduce = async (e) => {
        e.preventDefault();
        setGeneralError("");
        setSuccessMessage("");

        if (!selectedProduce || buyQuantity <= 0) {
            return setGeneralError("Please select an item and a valid quantity.");
        }

        const payload = {
            produceId: selectedProduce._id,
            quantity: buyQuantity,
        };

        try {
            await API.post("/orders", payload); // POST /api/orders (Restaurant is the customer/buyer)
            setSuccessMessage(`Successfully purchased ${buyQuantity} units of ${selectedProduce.name}!`);
            
            // Clean up and refresh lists
            setSelectedProduce(null);
            setBuyQuantity(1);
            fetchProduceMarket(); // Update the stock in the market view
            fetchPurchaseOrders(); // Update the purchase history
            setActiveTab("purchases"); // Switch to view the purchase history

        } catch (err) {
            const msg = err.response?.data?.message || "Failed to place produce order.";
            setGeneralError(msg);
            setSuccessMessage("");
        }
    };


    // --- UI Rendering ---

    const renderBuyModal = () => {
        if (!selectedProduce) return null;

        const maxQuantity = selectedProduce.quantity;

        return (
            <div className="modal-overlay" onClick={() => setSelectedProduce(null)}>
                <div className="modal-content" onClick={e => e.stopPropagation()}>
                    <h3>Order Produce: {selectedProduce.name}</h3>
                    <p>Price per unit: **{formatRupees(selectedProduce.price)}**</p>
                    <p>Available in stock: **{selectedProduce.quantity} units**</p>
                    
                    {successMessage && <p className="success">{successMessage}</p>}
                    {generalError && <p className="error">{generalError}</p>}

                    <form onSubmit={handleBuyProduce}>
                        <label>Quantity:</label>
                        <input
                            type="number"
                            value={buyQuantity}
                            onChange={(e) => setBuyQuantity(Math.min(Number(e.target.value), maxQuantity))}
                            min={1}
                            max={maxQuantity}
                            required
                        />
                        <p>Total Estimated Price: **{formatRupees(buyQuantity * selectedProduce.price)}**</p>
                        
                        <div className="modal-actions">
                            <button type="submit" className="primary-btn" disabled={buyQuantity > maxQuantity || buyQuantity <= 0}>Confirm Purchase</button>
                            <button type="button" onClick={() => setSelectedProduce(null)} className="secondary-btn">Cancel</button>
                        </div>
                    </form>
                </div>
            </div>
        );
    };

    const renderProduceMarket = () => (
        <section className="module produce-market">
            {produceError && <p className="error">{produceError}</p>}
            
            {!produceError && (
                <div className="product-grid">
                    {produceMarket.length > 0 ? (
                        produceMarket.map(item => (
                            <div className="product-card" key={item._id}>
                                <img 
                                    src={item.imageUrl || "https://via.placeholder.com/132.png?text=Produce"} 
                                    alt={item.name} 
                                    style={{ height: '150px' }}
                                />
                                <h4>{item.name}</h4>
                                <p>Farmer: **{item.farmerId?.name || 'N/A'}**</p>
                                <p className="price">Price: {formatRupees(item.price)}</p>
                                <p>Available: **{item.quantity} units**</p>
                                
                                <button 
                                    onClick={() => setSelectedProduce(item)} 
                                    disabled={item.quantity <= 0}
                                >
                                    {item.quantity > 0 ? 'Buy Produce' : 'Out of Stock'}
                                </button>
                            </div>
                        ))
                    ) : (
                        <p>No farm produce is currently available in the marketplace.</p>
                    )}
                </div>
            )}
        </section>
    );

    return (
        <div>
            {renderBuyModal()} {/* RENDER THE BUY MODAL */}
            <nav className="top-navbar">
                <div className="navbar-brand"><span>Farmazon</span></div>
                <ul className="navbar-links">
                    <li className={activeTab === "menu" ? "active" : ""} onClick={() => setActiveTab("menu")}>My Menu</li>
                    <li className={activeTab === "add" ? "active" : ""} onClick={() => setActiveTab("add")}>Add Menu Item</li>
                    {/* *** NEW NAVIGATION ITEM *** */}
                    <li className={activeTab === "buy" ? "active" : ""} onClick={() => setActiveTab("buy")}>Buy Product</li>
                    <li className={activeTab === "purchases" ? "active" : ""} onClick={() => setActiveTab("purchases")}>Purchases (History)</li>
                    <li className={activeTab === "sales" ? "active" : ""} onClick={() => setActiveTab("sales")}>Sales Orders</li>
                    <li onClick={onLogout}>Logout ({user.name})</li>
                </ul>
            </nav>
            <div className="dashboard-main">
                <header className="dashboard-header">
                    <h2>
                        {activeTab === 'add' && 'List New Menu Item'}
                        {activeTab === 'menu' && 'Your Current Menu Items'}
                        {activeTab === 'buy' && '🥕 Marketplace: Buy Products from Farmers'} {/* *** NEW HEADER *** */}
                        {activeTab === 'purchases' && '📦 Items Purchased (Buying Produce History)'}
                        {activeTab === 'sales' && '💰 Items Sold (Selling Menu Items)'}
                    </h2>
                    {generalError && <p className="error">{generalError}</p>}
                </header>

                {/* --- ADD MENU ITEM TAB --- */}
                {activeTab === "add" && (
                    <section className="module add-menu">
                        <form onSubmit={addMenuItem}>
                            <input name="name" placeholder="Name of Dish/Item" value={form.name} onChange={handleInputChange} required />
                            <input name="price" type="number" placeholder="Price (₹)" value={form.price} onChange={handleInputChange} step="0.01" min="0" required />
                            <textarea name="description" placeholder="Description of Dish" value={form.description} onChange={handleInputChange} />
                            <input type="file" onChange={handleImageChange} accept="image/*" required={!imageFile} />
                            <button type="submit">Add Menu Item</button>
                        </form>
                    </section>
                )}

                {/* --- MENU LIST TAB --- */}
                {activeTab === "menu" && (
                    <section className="module menu-list">
                        {menuError && <p className="error">{menuError}</p>}
                        
                        {!menuError && (
                            <div className="product-grid">
                                {menuItems.length > 0 ? (
                                    menuItems.map((item) => (
                                        <div className="product-card" key={item._id}>
                                            <img src={item.imageUrl || "https://via.placeholder.com/132.png?text=Menu"} alt={item.name} />
                                            <h4>{item.name}</h4>
                                            <p>{item.description}</p>
                                            <p className="price">
                                                Price: **{formatRupees(item.price)}**
                                            </p>
                                            
                                            {/* Price Update Logic */}
                                            {editItemId === item._id ? (
                                                <div style={{ marginTop: 10 }}>
                                                    <input
                                                        type="number"
                                                        placeholder="New Price"
                                                        value={newPrice}
                                                        onChange={(e) => setNewPrice(e.target.value)}
                                                        min={0}
                                                        step="0.01"
                                                        style={{ width: '100px', marginRight: '5px', padding: '6px' }}
                                                    />
                                                    <button onClick={() => updateMenuItemPrice(item._id)}>Save</button>
                                                    <button onClick={() => setEditItemId(null)}>Cancel</button>
                                                </div>
                                            ) : (
                                                <button onClick={() => setEditItemId(item._id)}>Update Price</button>
                                            )}
                                        </div>
                                    ))
                                ) : (
                                    <p>You have no menu items listed yet. Click **Add Menu Item** to begin!</p>
                                )}
                            </div>
                        )}
                    </section>
                )}
                
                {/* --- *** NEW: BUY PRODUCE MARKETPLACE TAB *** --- */}
                {activeTab === "buy" && renderProduceMarket()}


                {/* --- PURCHASES TAB (Restaurant is the Buyer, History) --- */}
                {activeTab === "purchases" && (
                    <section className="module orders">
                        {purchaseError && <p className="error">{purchaseError}</p>}
                        {!purchaseError && (
                            <div className="product-grid">
                                {purchaseOrders.length > 0 ? (
                                    purchaseOrders.map(order => (
                                        <div key={order._id} className="product-card purchase-card">
                                            <img 
                                                src={order.imageUrl || "https://via.placeholder.com/132.png?text=Produce"}
                                                alt={order.itemName} 
                                                style={{ height: '150px' }}
                                            />
                                            <h4>Purchase: {order.itemName} ({order.quantity} units)</h4>
                                            <p>From: <b>{order.sellerName}</b></p>
                                            <p className="price">Total: {formatRupees(order.totalPrice)}</p>
                                            <div className="status-block">
                                                Status: <span className={`status ${order.status}`}>{order.status}</span>
                                            </div>
                                            {/* R is the Buyer, status updates are handled by the Seller (Farmer) */}
                                        </div>
                                    ))
                                ) : (
                                    <p>You have not placed any orders for farm produce yet. Go to **Buy Produce** to order!</p>
                                )}
                            </div>
                        )}
                    </section>
                )}

                {/* --- SALES TAB (Restaurant is the Seller, History/Actions) --- */}
                {activeTab === "sales" && (
                    <section className="module orders">
                        {salesError && <p className="error">{salesError}</p>}
                        {!salesError && (
                            <div className="product-grid">
                                {salesOrders.length > 0 ? (
                                    salesOrders.map(order => (
                                        <div key={order._id} className="product-card sales-card">
                                            <img 
                                                src={order.imageUrl || "https://via.placeholder.com/132.png?text=Dish"}
                                                alt={order.itemName} 
                                                style={{ height: '150px' }}
                                            />
                                            <h4>Sale: {order.itemName} ({order.quantity} units)</h4>
                                            <p>To: <b>{order.buyerName}</b></p>
                                            <p className="price">Total: {formatRupees(order.totalPrice)}</p>
                                            <div className="status-block">
                                                Status: <span className={`status ${order.status}`}>{order.status}</span>
                                            </div>
                                            
                                            <div className="order-actions" style={{ display: 'flex', gap: '5px', marginTop: '10px' }}>
                                                {order.status === "pending" && (
                                                    <>
                                                        <button onClick={() => updateOrderStatus(order._id, "accepted", true)}>Accept</button>
                                                        <button onClick={() => updateOrderStatus(order._id, "rejected", true)}>Reject</button>
                                                    </>
                                                )}
                                                {order.status === "accepted" && (
                                                    <button onClick={() => updateOrderStatus(order._id, "delivered", true)}>Mark Delivered</button>
                                                )}
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <p>No menu items have been ordered by customers yet.</p>
                                )}
                            </div>
                        )}
                    </section>
                )}
            </div>
        </div>
    );
}