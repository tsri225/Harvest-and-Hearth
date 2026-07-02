import React, { useState, useEffect } from "react";
import API from "./api";
import "./FarmerDashboard.css";

export default function FarmerDashboard({ user, onLogout }) {
    const [produceList, setProduceList] = useState([]);
    const [ordersList, setOrdersList] = useState([]); 
    
    // Separate error states for data fetching errors
    const [produceError, setProduceError] = useState(""); 
    const [ordersError, setOrdersError] = useState(""); 
    
    // General error for form/action submission errors (like updateOrderStatus)
    const [form, setForm] = useState({ name: "", quantity: "", price: "", description: "" });
    const [imageFile, setImageFile] = useState(null);
    const [error, setError] = useState(""); 
    const [activeTab, setActiveTab] = useState("add");
    const [editUnitsId, setEditUnitsId] = useState(null);
    const [newUnits, setNewUnits] = useState("");


    const fetchFarmerProduce = async () => {
        try {
            const res = await API.get("/farmer/dashboard/products");
            setProduceList(res.data);
            setProduceError(""); 
        } catch (error) {
            console.error("Error loading farm inventory:", error);
            setProduceError("Failed to load your farm inventory.");
        }
    };

    const fetchFarmerOrders = async () => {
        try {
            const res = await API.get("/farmer/dashboard/orders");
            setOrdersList(res.data); 
            setOrdersError(""); 
        } catch (error) {
            console.error("Error loading customer orders:", error);
            setOrdersError("Failed to load customer orders.");
        }
    };

    useEffect(() => {
        fetchFarmerProduce();
        fetchFarmerOrders();
        // eslint-disable-next-line
    }, []);

    const handleInputChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
    const handleImageChange = (e) => setImageFile(e.target.files[0]);

    const addProduce = async (e) => {
        e.preventDefault();
        const formData = new FormData();
        formData.append("name", form.name);
        formData.append("quantity", Number(form.quantity));
        formData.append("price", Number(form.price));
        if (form.description) formData.append("description", form.description);
        if (imageFile) formData.append("image", imageFile);

        try {
            await API.post("/farmer/produce", formData, { headers: { "Content-Type": "multipart/form-data" } });
            setForm({ name: "", quantity: "", price: "", description: "" });
            setImageFile(null);
            fetchFarmerProduce(); 
            setError("");
            setActiveTab("products");
        } catch (err) {
            setError(err.response?.data?.message || "Failed to add produce");
        }
    };

    const updateOrderStatus = async (orderId, status) => {
        try {
            await API.put(`/orders/${orderId}/status`, { status });
            fetchFarmerOrders(); 
            // FIX: Clear the general error state on successful status update
            setError(""); 
        } catch (err) {
             // FIX: Set a specific error message for failed updates
            setError(err.response?.data?.message || "Failed to update order status");
        }
    };

    const handleAddUnits = (produceId) => {
        setEditUnitsId(produceId);
        setNewUnits("");
    };

    const submitUnits = async (produceId) => {
        if (!newUnits || isNaN(Number(newUnits)) || Number(newUnits) < 1) return;
        try {
            const data = {};
            const prod = produceList.find(p => p._id === produceId);
            data.quantity = Number(prod.quantity) + Number(newUnits);
            await API.put(`/farmer/produce/${produceId}`, data); 
            fetchFarmerProduce(); 
            setEditUnitsId(null);
            setNewUnits("");
            setError("");
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to update units');
        }
    };

    const formatRupees = v => v !== undefined && v !== null && !isNaN(Number(v))
        ? "₹" + Number(v).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        : "--";

    return (
        <div>
            <nav className="top-navbar">
                <div className="navbar-brand"><span>Farmazon</span></div>
                <ul className="navbar-links">
                    <li className={activeTab === "add" ? "active" : ""} onClick={() => setActiveTab("add")}>Add Product</li>
                    <li className={activeTab === "products" ? "active" : ""} onClick={() => setActiveTab("products")}>Product List</li>
                    <li className={activeTab === "orders" ? "active" : ""} onClick={() => setActiveTab("orders")}>Orders</li>
                    <li onClick={onLogout}>Logout ({user.name})</li>
                </ul>
            </nav>
            <div className="dashboard-main">
                <header className="dashboard-header">
                    <h2>
                        {activeTab === 'add' && 'List New Produce'}
                        {activeTab === 'products' && 'My Farm Inventory'}
                        {activeTab === 'orders' && 'Customer Orders'}
                    </h2>
                    {/* General error state for status updates / form submission */}
                    {error && activeTab !== 'orders' && activeTab !== 'products' && <p className="error">{error}</p>}
                </header>

                {/* --- ADD PRODUCE TAB --- */}
                {activeTab === "add" && (
                    <section className="module add-produce">
                        <form onSubmit={addProduce}>
                            <input name="name" placeholder="Name" value={form.name} onChange={handleInputChange} required />
                            <input name="quantity" type="number" placeholder="Quantity (units/kg)" value={form.quantity} onChange={handleInputChange} min="1" required />
                            <input name="price" type="number" placeholder="Price per unit (₹)" value={form.price} onChange={handleInputChange} step="0.01" min="0" required />
                            <textarea name="description" placeholder="Description" value={form.description} onChange={handleInputChange} />
                            <input type="file" onChange={handleImageChange} accept="image/*" required={!imageFile} />
                            <button type="submit">Add Produce</button>
                        </form>
                    </section>
                )}

                {/* --- PRODUCT LIST TAB --- */}
                {activeTab === "products" && (
                    <section className="module product-list">
                        {produceError && <p className="error">{produceError}</p>} 
                        {error && <p className="error">{error}</p>} {/* Display general error in this tab too */}
                        
                        {!produceError && (
                            <div className="product-grid">
                                {produceList.length > 0 ? (
                                    produceList.map((p) => (
                                        <div className="product-card" key={p._id}>
                                            <img src={p.imageUrl || "https://via.placeholder.com/132.png?text=No+Image"} alt={p.name} />
                                            <h4>{p.name}</h4>
                                            <p className="price">
                                                {formatRupees(p.price)}/unit
                                                <br/>
                                                Available: **{p.quantity} units**
                                            </p>
                                            
                                            {editUnitsId === p._id ? (
                                                <div style={{ marginTop: 10 }}>
                                                    <input
                                                        type="number"
                                                        placeholder="Add Units"
                                                        value={newUnits}
                                                        onChange={(e) => setNewUnits(e.target.value)}
                                                        min={1}
                                                        style={{ width: '100px', marginRight: '5px', padding: '6px' }}
                                                    />
                                                    <button
                                                        className="order-btn"
                                                        style={{ width: 'auto', padding: '6px 12px', fontSize: '0.9rem', margin: '0 5px 0 0' }}
                                                        onClick={() => submitUnits(p._id)}
                                                    >
                                                        Save
                                                    </button>
                                                    <button
                                                        className="secondary-btn"
                                                        style={{ padding: '6px 12px', fontSize: '0.9rem', background: '#ccc', color: '#333' }}
                                                        onClick={() => { setEditUnitsId(null); setNewUnits(""); setError(""); }}
                                                    >
                                                        Cancel
                                                    </button>
                                                </div>
                                            ) : (
                                                <button className="order-btn" onClick={() => handleAddUnits(p._id)}>
                                                    Update Inventory
                                                </button>
                                            )}
                                        </div>
                                    ))
                                ) : (
                                    <p>You have no produce listed. Go to the "Add Product" tab to list some!</p>
                                )}
                            </div>
                        )}
                    </section>
                )}

                {/* --- ORDERS TAB --- */}
                {activeTab === "orders" && (
                    <section className="module orders">
                        {/* Display specific fetch error OR general action error */}
                        {ordersError && <p className="error">{ordersError}</p>} 
                        {!ordersError && error && <p className="error">{error}</p>}
                        
                        {!ordersError && (
                            <div className="product-grid">
                                {ordersList.length > 0 ? (
                                    ordersList.map((order) => (
                                        <div className="product-card" key={order._id}>
                                            <img 
                                                src={order.imageUrl || "https://via.placeholder.com/132.png?text=Order"}
                                                alt={order.itemName} 
                                                style={{ height: '150px' }}
                                            />
                                            <h4>Order for {order.itemName}</h4>
                                            <div className="price">
                                                **{order.quantity} units**
                                                <br/>
                                                Total: {formatRupees(order.totalPrice)}
                                            </div>
                                            
                                            <div className="farmer">
                                                Buyer: <b>{order.buyerName}</b>
                                            </div>
                                            
                                            <div className="status-block">
                                                Status: <span className={`status ${order.status}`}>{order.status}</span>
                                            </div>

                                            <div className="order-actions" style={{ display: 'flex', gap: '5px', marginTop: '10px' }}>
                                                {order.status === "pending" && (
                                                    <>
                                                        <button onClick={() => updateOrderStatus(order._id, "accepted")}>
                                                            Accept
                                                        </button>
                                                        <button onClick={() => updateOrderStatus(order._id, "rejected")}>
                                                            Reject
                                                        </button>
                                                    </>
                                                )}
                                                {order.status === "accepted" && (
                                                    <button onClick={() => updateOrderStatus(order._id, "delivered")}>
                                                        Mark Delivered
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <p>No new orders at the moment.</p>
                                )}
                            </div>
                        )}
                    </section>
                )}
            </div>
        </div>
    );
}