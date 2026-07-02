import React, { useState, useEffect } from "react";
import API from "./api";
import "./App.css"; // Assuming CSS styles are here

export default function CustomerDashboard({ user, onLogout }) {
    
    // --- State Declarations ---
    
    const [produceList, setProduceList] = useState([]);
    const [restaurantList, setRestaurantList] = useState([]);
    const [orders, setOrders] = useState([]);
    
    const [orderModal, setOrderModal] = useState({ open: false, item: null, type: "" });
    const [quantity, setQuantity] = useState("");
    
    // Error/Message States
    const [error, setError] = useState("");
    const [successMsg, setSuccessMsg] = useState("");
    
    // UI States
    const [activeTab, setActiveTab] = useState("groceries"); 
    const [selectedRestaurant, setSelectedRestaurant] = useState(null); 
    const [restaurantMenu, setRestaurantMenu] = useState([]);


    // --- Helper Functions ---
    const formatRupees = v => v !== undefined && v !== null && !isNaN(Number(v))
        ? "₹" + Number(v).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        : "--";

    
    // --- Data Fetching Functions (CRITICAL FIXES HERE) ---

    // Fetches all produce items from all farmers
    const fetchProduce = async () => {
        try {
            // FIX: Using the correct, consolidated route if not routed by farmer
            const res = await API.get("/produce"); // Assuming this is now a general produce list route
            setProduceList(res.data);
            setError(""); // Clear error on successful load
        } catch {
            setError("Failed to load produce list.");
        }
    };

    // Fetches the list of all restaurants
    const fetchRestaurants = async () => {
        try {
            // FIX: Use the specific /api/restaurants route
            const res = await API.get("/restaurants");
            setRestaurantList(res.data);
        } catch (e) {
            console.error("Failed to load restaurants:", e);
            // Don't set a global error here, as the page can still load
        }
    };

    // Fetches the customer's entire order history
    const fetchOrders = async () => {
        try {
            // FIX: Use the correct /api/customer/orders route from customerRoutes.js
            const res = await API.get("/customer/orders"); 
            setOrders(res.data);
            // Clear general error if this fetch was the only one failing
            if (error === "Failed to load orders") setError(""); 
        } catch (e) {
            console.error("Error loading customer orders:", e);
            setError("Failed to load orders");
        }
    };

    // FUNCTION: Fetch the menu when a restaurant card is clicked
    const viewRestaurantMenu = async (restaurant) => {
        setSelectedRestaurant(restaurant);
        setRestaurantMenu([]); // Clear previous menu
        
        try {
            // FIX: Use the correct /api/menu/:restaurantId route from customerRoutes.js
            const res = await API.get(`/menu/${restaurant._id}`); 
            setRestaurantMenu(res.data);
            setError(""); // Clear previous errors
        } catch (e) {
            console.error(`Error loading menu for ${restaurant.name}:`, e);
            setError(`Failed to load menu for ${restaurant.name}`);
            setRestaurantMenu([]);
        }
    };
    
    // --- Modal and Tab Handlers ---

    const backToRestaurantList = () => {
        setSelectedRestaurant(null);
        setRestaurantMenu([]);
        setError("");
    };

    const openOrderModal = (item, type) => {
        setOrderModal({ open: true, item, type });
        setQuantity(""); setError(""); setSuccessMsg("");
    };

    const closeOrderModal = () => {
        setOrderModal({ open: false, item: null, type: "" });
        setQuantity(""); setError(""); setSuccessMsg("");
    };

    const placeOrder = async (e) => {
        e.preventDefault();
        if (!orderModal.item || !quantity) return setError("Please enter quantity");
        
        const qtyNum = Number(quantity);
        if (isNaN(qtyNum) || qtyNum < 1) return setError("Quantity must be a positive number.");
        
        let endpoint = "/orders"; // Assuming order POST is handled at a generic /api/orders route
        let payload = { quantity: qtyNum };
        
        if (orderModal.type === "grocery") {
            payload.produceId = orderModal.item._id;
            // Assuming produce items have a farmerId and quantity property
            if (qtyNum > orderModal.item.quantity) return setError(`Only ${orderModal.item.quantity} units available.`);
        } else if (orderModal.type === "food") {
            // Assuming menu items have a restaurantId property
            payload.menuItemId = orderModal.item._id; 
        }

        try {
            await API.post(endpoint, payload);
            setSuccessMsg("Order placed successfully! Please check your orders tab.");
            
            // Refresh data
            fetchProduce(); 
            fetchOrders();

            setTimeout(() => {
                setOrderModal({ open: false, item: null, type: "" });
            }, 900);
        } catch (err) {
            setError(err.response?.data?.message || "Failed to place order");
        }
    };

    // --- Component Mount Effect ---
    useEffect(() => {
        fetchProduce();
        fetchRestaurants(); 
        fetchOrders();
        // eslint-disable-next-line
    }, []);

    
    // --- JSX Rendering ---
    return (
        <div>
            <nav className="top-navbar">
                <div className="navbar-brand"><span>Farmazon</span></div>
                <ul className="navbar-links">
                    <li className={activeTab === "groceries" ? "active" : ""} onClick={() => setActiveTab("groceries")}>Groceries</li>
                    <li className={activeTab === "food" ? "active" : ""} onClick={() => { setActiveTab("food"); backToRestaurantList(); }}>Restaurants</li>
                    <li className={activeTab === "orders" ? "active" : ""} onClick={() => setActiveTab("orders")}>Your Orders</li>
                    <li onClick={onLogout}>Logout ({user.name})</li>
                </ul>
            </nav>

            <div className="dashboard-main">
                <header className="dashboard-header">
                    <h2>Welcome, {user.name}</h2>
                    {error && <p className="error">{error}</p>}
                </header>

                {/* ----------------- GROCERIES TAB ----------------- */}
                {activeTab === "groceries" && (
                    <section>
                        <h3>Available Groceries</h3>
                        <div className="product-grid">
                            {produceList.length > 0 ? (
                                produceList.map(p => (
                                    <div key={p._id} className="product-card">
                                        <img src={p.imageUrl || "https://via.placeholder.com/132.png?text=No+Image"} alt={p.name} />
                                        <h4>{p.name}</h4>
                                        <div className="price">{formatRupees(p.price)} • {p.quantity} units</div>
                                        {/* Assuming farmerId is populated in the backend Produce query */}
                                        <div className="farmer">Farmer: <b>{p.farmerId?.name || 'N/A'}</b></div>
                                        <button className="order-btn" disabled={p.quantity === 0} onClick={() => openOrderModal(p, "grocery")}>
                                            {p.quantity === 0 ? "Out of Stock" : "Buy Now"}
                                        </button>
                                    </div>
                                ))
                            ) : (
                                <p>No farm produce available right now.</p>
                            )}
                        </div>
                    </section>
                )}

                {/* ----------------- FOOD/RESTAURANT TAB ----------------- */}
                {activeTab === "food" && (
                    <section>
                        {selectedRestaurant ? (
                            // SHOW RESTAURANT MENU
                            <>
                                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                                    <h3>Menu for {selectedRestaurant.name}</h3>
                                    <button onClick={backToRestaurantList} className="order-btn" style={{backgroundColor: '#607D8B'}}>← Back to Restaurants</button>
                                </div>
                                <div className="product-grid">
                                    {restaurantMenu.length > 0 ? (
                                        restaurantMenu.map(item => (
                                            <div key={item._id} className="product-card" style={{borderColor: '#239B56'}}>
                                                <img src={item.imageUrl || "https://via.placeholder.com/132.png?text=Menu+Item"} alt={item.name} />
                                                <h4>{item.name}</h4>
                                                <p>{item.description}</p>
                                                <div className="price">Price: **{formatRupees(item.price)}**</div>
                                                <button className="order-btn" onClick={() => openOrderModal(item, "food")}>Order Food</button>
                                            </div>
                                        ))
                                    ) : (
                                        <p>No menu items available for this restaurant yet.</p>
                                    )}
                                </div>
                            </>
                        ) : (
                            // SHOW RESTAURANT LIST
                            <>
                                <h3>Restaurants</h3>
                                <div className="product-grid">
                                    {restaurantList.length > 0 ? (
                                        restaurantList.map(r => (
                                            // Clickable card to view the menu
                                            <div key={r._id} className="product-card" onClick={() => viewRestaurantMenu(r)} style={{cursor: 'pointer'}}>
                                                <img src={r.imageUrl || "https://via.placeholder.com/132.png?text=Restaurant"} alt={r.name} />
                                                <h4>{r.name}</h4>
                                                <p>{r.description || 'Great restaurant food!'}</p>
                                                <button className="order-btn">View Menu →</button>
                                            </div>
                                        ))
                                    ) : (
                                        <p>No restaurants found.</p>
                                    )}
                                </div>
                            </>
                        )}
                    </section>
                )}
                {/* ----------------- END FOOD/RESTAURANT TAB ----------------- */}

                {/* ----------------- ORDERS TAB ----------------- */}
                {activeTab === "orders" && (
                    <section>
                        <h3>Your Orders</h3>
                        <div className="product-grid">
                            {orders.length > 0 ? (
                                orders.map(order => (
                                    <div key={order._id} className="product-card">
                                        <img src={order.imageUrl || "https://via.placeholder.com/132.png?text=Order"} alt={order.itemName} />
                                        <h4>{order.itemName} ({order.quantity} units)</h4>
                                        <div className="price">Total: **{formatRupees(order.totalPrice)}**</div>
                                        <div className="farmer">{order.type === "grocery" ? `Source: ${order.sellerName} (Farmer)` : `Source: ${order.sellerName} (Restaurant)`}</div>
                                        <div className={`status ${order.status}`}>{order.status}</div>
                                    </div>
                                ))
                            ) : (
                                <p>You have not placed any orders yet.</p>
                            )}
                        </div>
                    </section>
                )}
                {/* ----------------- END ORDERS TAB ----------------- */}


                {/* ----------------- ORDER MODAL ----------------- */}
                {orderModal.open && (
                    <div className="modal-backdrop" onClick={closeOrderModal}>
                        <div className="modal-content" onClick={e => e.stopPropagation()}>
                            <h3>Place Order - {orderModal.item.name}</h3>
                            {orderModal.type === "grocery" && <p>Available: {orderModal.item.quantity} units @ {formatRupees(orderModal.item.price)}/unit</p>}
                            {orderModal.type === "food" && <p>Ordering from **{selectedRestaurant?.name || 'Restaurant'}**. Price: {formatRupees(orderModal.item.price)}/unit</p>}
                            
                            <form onSubmit={placeOrder}>
                                <input
                                    type="number"
                                    min="1"
                                    // Set Max for grocery, leave blank for food (assuming no stock limit on menu items)
                                    max={orderModal.type === "grocery" ? orderModal.item.quantity : ""} 
                                    placeholder="Enter quantity"
                                    value={quantity}
                                    onChange={e => setQuantity(e.target.value)}
                                    required
                                />
                                <button type="submit">Order Now</button>
                            </form>
                            {error && <p className="error">{error}</p>}
                            {successMsg && <p className="success-msg">{successMsg}</p>}
                            <button className="modal-close" onClick={closeOrderModal}>Cancel</button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}