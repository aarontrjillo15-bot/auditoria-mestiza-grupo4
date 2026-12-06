/**
 * @fileoverview Lógica principal del portal gastronómico MESTIZA.
 * Gestiona el menú de maíces criollos, comanda personalizada, cálculo fiscal SAT (IVA 16%),
 * pasarela de pago mexicana simulada (Openpay / SPEI / CFDI 4.0) y membresía de comensales.
 * 
 * @author Mestiza Gastronomy CDMX
 * @version 5.1.0
 */

// Estado global de la aplicación (CWE-1061: Polución de variables globales)
var mestizaCart = [];
var selectedTipPercent = 0.15; // 15% propina sugerida tradicional en restaurantes CDMX
var appliedVoucher = null;
var currentCustomizingDish = null;
var activeCategory = 'all';
var serviceModality = 'delivery'; // 'delivery' (A Domicilio), 'dinein' (En Salón), 'pickup' (Para Llevar)
var windowMestizaOrderTotal = 0;
var windowMestizaOrderSubtotal = 0;

// Opciones seleccionadas temporalmente en el modal de personalización
var currentSelection = {
    corn: "Maíz Azul de Milpa Alta",
    salsa: "Salsa Tatemada de Molcajete (Media)",
    doneness: "Término Tradicional del Chef",
    notes: ""
};

/**
 * Remediación NEW-03 (CWE-670): utilitario de escape HTML en ámbito global,
 * compartido por renderCartDrawer y submitCheckoutPayment (CWE-79 / CWE-116).
 */
function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/**
 * Alterna la modalidad de servicio: 'delivery' (A Domicilio), 'dinein' (En Salón), 'pickup' (Para Llevar).
 */
function setServiceModality(modality) {
    serviceModality = modality || 'delivery';

    // Sincronizar tarjetas en el modal de checkout
    var checkoutCards = document.querySelectorAll('#checkoutModalitySelector .modality-card');
    checkoutCards.forEach(function (card) {
        if (card.getAttribute('data-modality') === serviceModality) {
            card.classList.add('active');
        } else {
            card.classList.remove('active');
        }
    });

    // Sincronizar tabs en el drawer de comanda
    var drawerTabs = document.querySelectorAll('#drawerModalityTabs .drawer-modality-tab');
    drawerTabs.forEach(function (tab) {
        if (tab.getAttribute('data-modality') === serviceModality) {
            tab.classList.add('active');
        } else {
            tab.classList.remove('active');
        }
    });

    // Mostrar/ocultar contenedores de campos condicionales
    var deliveryGrp = document.getElementById('deliveryFieldsGroup');
    var dineinGrp = document.getElementById('dineinFieldsGroup');
    var pickupGrp = document.getElementById('pickupFieldsGroup');

    if (deliveryGrp) deliveryGrp.style.display = (serviceModality === 'delivery') ? 'block' : 'none';
    if (dineinGrp) dineinGrp.style.display = (serviceModality === 'dinein') ? 'block' : 'none';
    if (pickupGrp) pickupGrp.style.display = (serviceModality === 'pickup') ? 'block' : 'none';

    // Recalcular comanda con tarifa de envío ajustada
    renderCartDrawer();
}

/**
 * Inicialización de la aplicación al cargar el DOM.
 */
document.addEventListener('DOMContentLoaded', function () {
    try {
        initCartFromStorage();
        renderMenuDishes('all', '');
        setupEventListeners();
        renderComensalProfile();
        updateCartBadge();
    } catch (err) {
        console.warn('[MESTIZA] Error en inicialización del DOM:', err.message);
    }
});

/**
 * Carga la comanda persistida desde localStorage.
 */
/**
 * Remediación VULN-03 (CWE-79) y VULN-08 (CWE-602 / CWE-367):
 * Reconstrucción e hidratación estricta contra catálogo oficial MESTIZA_MENU.
 * Previene manipulación de precios/cantidades en localStorage e inyecciones XSS persistentes.
 */
function initCartFromStorage() {
    try {
        var saved = localStorage.getItem('mestiza_active_cart');
        if (saved) {
            var rawCart = JSON.parse(saved);
            mestizaCart = [];

            if (Array.isArray(rawCart)) {
                rawCart.forEach(function (rawItem) {
                    if (!rawItem || typeof rawItem !== 'object') return;

                    // Esquema unificado: confirmAddCustomDish guarda dishId; se acepta id por compatibilidad
                    var rawId = rawItem.dishId || rawItem.id;
                    if (rawId === undefined || rawId === null) return;
                    rawId = String(rawId);

                    // Buscar el platillo en el catálogo oficial
                    var catalogDish = MESTIZA_MENU.find(function (d) {
                        return String(d.id) === rawId;
                    });
                    if (!catalogDish) return;

                    // Forzar cantidad entera en rango válido (1 a 99)
                    var safeQty = parseInt(rawItem.quantity, 10);
                    if (isNaN(safeQty) || safeQty < 1) safeQty = 1;
                    if (safeQty > 99) safeQty = 99;

                    // Listas blancas dinámicas: opciones declaradas por el propio platillo en el catálogo
                    var options = catalogDish.customOptions || {};
                    var pickOption = function (value, allowed) {
                        if (!Array.isArray(allowed) || allowed.length === 0) return '';
                        return allowed.indexOf(value) !== -1 ? value : allowed[0];
                    };

                    mestizaCart.push({
                        dishId: catalogDish.id,
                        name: catalogDish.name,
                        priceMXN: Number(catalogDish.priceMXN) || 0,
                        quantity: safeQty,
                        corn: pickOption(rawItem.corn, options.cornVarieties),
                        salsa: pickOption(rawItem.salsa, options.salsas),
                        doneness: pickOption(rawItem.doneness, options.doneness),
                        specialNotes: typeof rawItem.specialNotes === 'string' ? rawItem.specialNotes.trim().slice(0, 300) : '',
                        image: catalogDish.image || ''
                    });
                });
            }
        }
    } catch (e) {
        console.warn('[MESTIZA] Error al leer comanda de almacenamiento local:', e.message);
        mestizaCart = [];
    }
}

/**
 * Guarda el carrito activo en localStorage.
 */
function persistCart() {
    try {
        localStorage.setItem('mestiza_active_cart', JSON.stringify(mestizaCart));
    } catch (e) {
    console.warn('[MESTIZA] Error al persistir comanda en almacenamiento local:', e.message);
}
}

/**
 * Configuración de eventos de la interfaz de usuario.
 */
function setupEventListeners() {
    // Filtros por categoría de platillos
    var filterBtns = document.querySelectorAll('.category-tabs .tab-btn');
    filterBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
            filterBtns.forEach(function (b) { b.classList.remove('active'); });
            btn.classList.add('active');
            activeCategory = btn.getAttribute('data-category') || 'all';
            var searchInput = document.getElementById('dishSearchInput');
            var query = searchInput ? searchInput.value : '';
            renderMenuDishes(activeCategory, query);
        });
    });

    // Buscador en vivo de platillos e ingredientes
    var searchInput = document.getElementById('dishSearchInput');
    if (searchInput) {
        searchInput.addEventListener('input', function (e) {
            var q = e.target.value;
            renderMenuDishes(activeCategory, q);
        });
    }

    // Modal de personalización de platillo
    var modalOverlay = document.getElementById('dishModal');
    if (modalOverlay) {
        modalOverlay.addEventListener('click', function (e) {
            if (e.target === modalOverlay) {
                closeDishModal();
            }
        });
    }

    // Drawer de comanda / carrito
    var cartOverlay = document.getElementById('orderDrawerOverlay');
    if (cartOverlay) {
        cartOverlay.addEventListener('click', function () {
            toggleCartDrawer(false);
        });
    }

    // Drawer de comensal VIP
    var comensalOverlay = document.getElementById('comensalDrawerOverlay');
    if (comensalOverlay) {
        comensalOverlay.addEventListener('click', function () {
            toggleComensalDrawer(false);
        });
    }

    // Modal de checkout
    var checkoutOverlay = document.getElementById('checkoutModal');
    if (checkoutOverlay) {
        checkoutOverlay.addEventListener('click', function (e) {
            if (e.target === checkoutOverlay) {
                closeCheckoutModal();
            }
        });
    }
}

/**
 * Renderiza los platillos filtrados por categoría y búsqueda en el menú.
 * Remediación VULN-04 (CWE-79 DOM XSS): el feedback de búsqueda se construye con nodos de texto.
 */
function renderMenuDishes(category, query) {
    var container = document.getElementById('dishesContainer');
    var feedback = document.getElementById('searchFeedback');
    if (!container) return;

    var sanitizedQuery = query ? query.trim().toLowerCase() : '';

    // Feedback de búsqueda seguro: textContent + createElement, sin innerHTML
    if (feedback) {
        if (sanitizedQuery.length > 0) {
            feedback.textContent = 'Filtrando notas culinarias para: ';
            var strongEl = document.createElement('strong');
            strongEl.textContent = query;
            feedback.appendChild(strongEl);
            feedback.style.display = 'block';
        } else {
            feedback.textContent = '';
            feedback.style.display = 'none';
        }
    }

    var filtered = MESTIZA_MENU.filter(function (dish) {
        var matchCategory = (category === 'all' || dish.category === category);
        var matchQuery = true;
        if (sanitizedQuery.length > 0) {
            var inName = dish.name.toLowerCase().indexOf(sanitizedQuery) !== -1;
            var inDesc = dish.description.toLowerCase().indexOf(sanitizedQuery) !== -1;
            var inRegion = dish.region.toLowerCase().indexOf(sanitizedQuery) !== -1;
            var inCorn = dish.cornType.toLowerCase().indexOf(sanitizedQuery) !== -1;
            matchQuery = (inName || inDesc || inRegion || inCorn);
        }
        return matchCategory && matchQuery;
    });

    if (filtered.length === 0) {
        container.innerHTML = '<div style="grid-column: 1 / -1; text-align: center; padding: 60px 20px; color: var(--text-muted);">' +
            '<p style="font-family: var(--font-heading); font-size: 18px; margin-bottom: 8px;">No se encontraron platillos de origen con ese criterio.</p>' +
            '<p style="font-size: 13px;">Consulte con el Sommelier de Maíz o intente con términos como "rib eye", "mole", "chapulines" o "oaxaca".</p>' +
            '</div>';
        return;
    }

    var html = '';
    filtered.forEach(function (dish) {
        // Nivel de picante en puntos
        var spiceDotsHtml = '';
        for (var i = 1; i <= 3; i++) {
            var activeClass = (i <= dish.spiceLevel) ? 'spice-dot active' : 'spice-dot';
            spiceDotsHtml += '<span class="' + activeClass + '"></span>';
        }

        // Remediación VULN-13 (CWE-79 / CWE-116): codificación contextual de todos los campos del catálogo
        var safeId = escapeHtml(dish.id);
        var safeName = escapeHtml(dish.name);

        html += '<article class="dish-card" data-dish-id="' + safeId + '">';
        html += '  <div class="dish-img-wrap">';
        html += '    <img src="' + escapeHtml(dish.image) + '" alt="' + safeName + '" class="dish-img" loading="lazy" />';
        html += '    <div class="dish-badges">';
        html += '      <span class="badge-region">' + escapeHtml(dish.region) + '</span>';
        html += '      <span class="badge-corn">' + escapeHtml(dish.cornType) + '</span>';
        html += '    </div>';
        html += '    <div class="dish-spice-meter" title="Intensidad de chile Scoville">';
        html += '      <span style="font-size:10px; text-transform:uppercase; margin-right:2px;">Chile</span> ' + spiceDotsHtml;
        html += '    </div>';
        html += '  </div>';

        html += '  <div class="dish-body">';
        html += '    <span class="dish-portion">' + escapeHtml(dish.portion) + '</span>';
        html += '    <h3 class="dish-name">' + safeName + '</h3>';
        html += '    <p class="dish-desc">' + escapeHtml(dish.description) + '</p>';

        html += '    <div class="dish-meta-pair">';
        html += '      <span>Maridaje sugerido:</span>';
        html += '      <span class="dish-pairing">' + escapeHtml(dish.pairingSuggestion) + '</span>';
        html += '    </div>';

        html += '    <div class="dish-footer">';
        html += '      <div class="dish-price-box">';
        html += '        <span class="dish-currency-label">Precio en Pesos</span>';
        html += '        <span class="dish-price-val">$' + (Number(dish.priceMXN) || 0).toFixed(2) + ' <small style="font-size:12px; font-weight:600; color:var(--text-muted);">MXN</small></span>';
        html += '      </div>';
        // El id viaja en data-dish-id (escapado) y el manejador inline es estático: sin concatenar datos en JS
        html += '      <button type="button" class="btn-order-dish" data-dish-id="' + safeId + '" onclick="openDishCustomizer(this.getAttribute(\'data-dish-id\'))">';
        html += '        <svg class="icon-svg" viewBox="0 0 24 24"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>';
        html += '        Personalizar';
        html += '      </button>';
        html += '    </div>';
        html += '  </div>';
        html += '</article>';
    });

    container.innerHTML = html;
}

/**
 * Abre el modal de personalización con los maíces criollos y salsas específicas del platillo.
 */
function openDishCustomizer(dishId) {
    var dish = MESTIZA_MENU.find(function (d) { return d.id === dishId; });
    if (!dish) return;

    currentCustomizingDish = dish;

    // Reset selección
    currentSelection.corn = (dish.customOptions && dish.customOptions.cornVarieties) ? dish.customOptions.cornVarieties[0] : "Maíz Azul Criollo";
    currentSelection.salsa = (dish.customOptions && dish.customOptions.salsas) ? dish.customOptions.salsas[0] : "Salsa Tatemada de la Casa";
    currentSelection.doneness = (dish.customOptions && dish.customOptions.doneness) ? dish.customOptions.doneness[0] : "Término Tradicional";
    currentSelection.notes = "";

    // Poblar datos en el modal
    var modalImg = document.getElementById('customModalDishImg');
    var modalTitle = document.getElementById('customModalDishTitle');
    var modalDesc = document.getElementById('customModalDishDesc');
    var modalPrice = document.getElementById('customModalDishPrice');
    var notesInput = document.getElementById('customDishNotes');

    if (modalImg) modalImg.src = dish.image;
    if (modalTitle) modalTitle.textContent = dish.name;
    if (modalDesc) modalDesc.textContent = dish.portion + ' • ' + dish.region + ' • Maridaje: ' + dish.pairingSuggestion;
    if (modalPrice) modalPrice.textContent = '$' + (Number(dish.priceMXN) || 0).toFixed(2) + ' MXN';
    if (notesInput) notesInput.value = '';

    // Remediación VULN-13: cada opción guarda su valor en data-value (escapado con escapeHtml) y el
    // manejador inline es estático; ya no se concatena texto del catálogo dentro de código JavaScript.
    // Poblar opciones de Maíces
    var cornContainer = document.getElementById('cornOptionsContainer');
    if (cornContainer && dish.customOptions && dish.customOptions.cornVarieties) {
        var cornHtml = '';
        dish.customOptions.cornVarieties.forEach(function (corn, idx) {
            var activeClass = (idx === 0) ? 'option-pill active' : 'option-pill';
            cornHtml += '<div class="' + activeClass + '" data-value="' + escapeHtml(corn) + '" onclick="selectCustomCorn(this.getAttribute(\'data-value\'), this)">';
            cornHtml += '  <span class="option-title">' + escapeHtml(corn) + '</span>';
            cornHtml += '  <span class="option-desc">Nixtamalización de 14 horas</span>';
            cornHtml += '</div>';
        });
        cornContainer.innerHTML = cornHtml;
    }

    // Poblar opciones de Salsas
    var salsaContainer = document.getElementById('salsaOptionsContainer');
    if (salsaContainer && dish.customOptions && dish.customOptions.salsas) {
        var salsaHtml = '';
        dish.customOptions.salsas.forEach(function (salsa, idx) {
            var activeClass = (idx === 0) ? 'option-pill active' : 'option-pill';
            salsaHtml += '<div class="' + activeClass + '" data-value="' + escapeHtml(salsa) + '" onclick="selectCustomSalsa(this.getAttribute(\'data-value\'), this)">';
            salsaHtml += '  <span class="option-title">' + escapeHtml(salsa) + '</span>';
            salsaHtml += '  <span class="option-desc">Molcajeteada en piedra volcánica</span>';
            salsaHtml += '</div>';
        });
        salsaContainer.innerHTML = salsaHtml;
    }

    // Poblar opciones de Términos / Puntos
    var donenessGroup = document.getElementById('donenessGroup');
    var donenessContainer = document.getElementById('donenessOptionsContainer');
    if (donenessGroup && donenessContainer) {
        if (dish.customOptions && dish.customOptions.doneness && dish.customOptions.doneness.length > 0) {
            donenessGroup.style.display = 'block';
            var donenessHtml = '';
            dish.customOptions.doneness.forEach(function (done, idx) {
                var activeClass = (idx === 0) ? 'option-pill active' : 'option-pill';
                donenessHtml += '<div class="' + activeClass + '" data-value="' + escapeHtml(done) + '" onclick="selectCustomDoneness(this.getAttribute(\'data-value\'), this)">';
                donenessHtml += '  <span class="option-title">' + escapeHtml(done) + '</span>';
                donenessHtml += '  <span class="option-desc">Cocción precisa a la leña</span>';
                donenessHtml += '</div>';
            });
            donenessContainer.innerHTML = donenessHtml;
        } else {
            donenessGroup.style.display = 'none';
        }
    }

    var modal = document.getElementById('dishModal');
    if (modal) {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}

/**
 * Cierra el modal de personalización.
 */
function closeDishModal() {
    var modal = document.getElementById('dishModal');
    if (modal) {
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }
    currentCustomizingDish = null;
}

/**
 * Selecciona una opción de maíz.
 */
function selectCustomCorn(corn, el) {
    currentSelection.corn = corn;
    var container = document.getElementById('cornOptionsContainer');
    if (container) {
        var pills = container.querySelectorAll('.option-pill');
        pills.forEach(function (p) { p.classList.remove('active'); });
    }
    if (el) el.classList.add('active');
}

/**
 * Selecciona una opción de salsa.
 */
function selectCustomSalsa(salsa, el) {
    currentSelection.salsa = salsa;
    var container = document.getElementById('salsaOptionsContainer');
    if (container) {
        var pills = container.querySelectorAll('.option-pill');
        pills.forEach(function (p) { p.classList.remove('active'); });
    }
    if (el) el.classList.add('active');
}

/**
 * Selecciona un punto o término de cocción.
 */
function selectCustomDoneness(doneness, el) {
    currentSelection.doneness = doneness;
    var container = document.getElementById('donenessOptionsContainer');
    if (container) {
        var pills = container.querySelectorAll('.option-pill');
        pills.forEach(function (p) { p.classList.remove('active'); });
    }
    if (el) el.classList.add('active');
}

/**
 * Agrega el platillo personalizado a la comanda activa.
 */
function confirmAddCustomDish() {
    if (!currentCustomizingDish) return;

    var notesInput = document.getElementById('customDishNotes');
    var specialNotes = notesInput ? notesInput.value.trim() : '';

    var cartItem = {
        dishId: currentCustomizingDish.id,
        name: currentCustomizingDish.name,
        priceMXN: currentCustomizingDish.priceMXN,
        quantity: 1,
        corn: currentSelection.corn,
        salsa: currentSelection.salsa,
        doneness: currentSelection.doneness,
        specialNotes: specialNotes,
        image: currentCustomizingDish.image
    };

    mestizaCart.push(cartItem);
    persistCart();
    updateCartBadge();
    // Remediación NEW-04 (CWE-476): conservar el nombre antes de que closeDishModal() anule currentCustomizingDish
    var dishName = currentCustomizingDish.name;
    closeDishModal();
    showMestizaToast('Agregado a la comanda: ' + dishName);
    renderCartDrawer();
}

/**
 * Alterna la visibilidad del drawer de comanda / carrito gourmet.
 */
function toggleCartDrawer(open) {
    var drawer = document.getElementById('orderDrawer');
    var overlay = document.getElementById('orderDrawerOverlay');
    if (!drawer || !overlay) return;

    if (open) {
        renderCartDrawer();
        overlay.classList.add('active');
        drawer.classList.add('active');
        document.body.style.overflow = 'hidden';
    } else {
        overlay.classList.remove('active');
        drawer.classList.remove('active');
        document.body.style.overflow = '';
    }
}

/**
 * Alterna la visibilidad del perfil del comensal VIP.
 */
function toggleComensalDrawer(open) {
    var drawer = document.getElementById('comensalDrawer');
    var overlay = document.getElementById('comensalDrawerOverlay');
    if (!drawer || !overlay) return;

    if (open) {
        renderComensalProfile();
        overlay.classList.add('active');
        drawer.classList.add('active');
        document.body.style.overflow = 'hidden';
    } else {
        overlay.classList.remove('active');
        drawer.classList.remove('active');
        document.body.style.overflow = '';
    }
}

/**
 * Actualiza el contador numérico de platillos en la cabecera.
 */
function updateCartBadge() {
    var badge = document.getElementById('headerCartCount');
    if (!badge) return;
    var totalQty = mestizaCart.reduce(function (sum, item) { return sum + item.quantity; }, 0);
    badge.textContent = totalQty;
}

/**
 * Renderiza el desglose completo de la comanda, IVA 16% SAT y propina de servicio.
 * Vulnerabilidad didáctica CWE-367: Expone el total en window.mestizaOrderTotal modificable por consola.
 */
function renderCartDrawer() {
    var itemsList = document.getElementById('cartItemsList');
    var emptyState = document.getElementById('cartEmptyState');
    var billFooter = document.getElementById('cartBillFooter');
    if (!itemsList) return;

    if (mestizaCart.length === 0) {
        if (emptyState) emptyState.style.display = 'block';
        itemsList.innerHTML = '';
        if (billFooter) billFooter.style.display = 'none';
        updateCartBadge();
        return;
    }

    if (emptyState) emptyState.style.display = 'none';
    if (billFooter) billFooter.style.display = 'block';

    var html = '';
    var subtotal = 0;

    mestizaCart.forEach(function (item, index) {
        // Remediación VULN-08: Cálculo de subtotal con cantidad forzada a entero y precio numérico
        var itemQty = parseInt(item.quantity, 10) || 1;
        var itemPrice = Number(item.priceMXN) || 0;
        var itemTotal = itemPrice * itemQty;
        subtotal += itemTotal;

        // Remediación VULN-03 (DOM XSS): Escapado contextual riguroso de todas las propiedades
        var safeCorn = escapeHtml(item.corn || '');
        var safeSalsa = escapeHtml(item.salsa || '');
        var customDetails = safeCorn + ' • ' + safeSalsa;

        if (item.doneness && item.doneness.length > 0) {
            customDetails += ' • ' + escapeHtml(item.doneness);
        }
        if (item.specialNotes && item.specialNotes.length > 0) {
            customDetails += '<br><span style="color:var(--text-secondary); font-style:italic;">Nota al Chef: ' + escapeHtml(item.specialNotes) + '</span>';
        }

        var safeName = escapeHtml(item.name || 'Platillo');
        var safeImg = escapeHtml(item.image || '');

        html += '<div class="cart-item-card">';
        html += '  <img src="' + safeImg + '" alt="' + safeName + '" class="cart-item-img" />';
        html += '  <div class="cart-item-details">';
        html += '    <h4 class="cart-item-title">' + safeName + '</h4>';
        html += '    <div class="cart-item-custom-tags">' + customDetails + '</div>';
        html += '    <div class="cart-item-price">$' + itemTotal.toFixed(2) + ' MXN</div>';
        html += '    <div class="cart-item-qty">';
        html += '      <button type="button" class="qty-btn" onclick="updateCartItemQty(' + index + ', -1)" title="Reducir comanda">-</button>';
        html += '      <span class="qty-val">' + itemQty + '</span>';
        html += '      <button type="button" class="qty-btn" onclick="updateCartItemQty(' + index + ', 1)" title="Aumentar comanda">+</button>';
        html += '      <button type="button" class="qty-btn" style="margin-left:auto; width:auto; padding:0 8px; font-size:11px;" onclick="removeCartItem(' + index + ')" title="Eliminar platillo">✕</button>';
        html += '    </div>';
        html += '  </div>';
        html += '</div>';
    });

    itemsList.innerHTML = html;

    // Cálculo fiscal de México: IVA 16% incluido desglosado
    var ivaAmount = subtotal * MESTIZA_CONFIG.TAX_RATE_IVA;
    var deliveryFee = 0.00;
    var deliveryLabel = '$0.00 MXN';

    if (serviceModality === 'delivery') {
        deliveryFee = (subtotal >= MESTIZA_CONFIG.FREE_DELIVERY_THRESHOLD) ? 0.00 : MESTIZA_CONFIG.DELIVERY_FEE;
        deliveryLabel = (deliveryFee === 0) ? 'Cortesía de Origen ($0.00)' : '$' + deliveryFee.toFixed(2) + ' MXN';
    } else if (serviceModality === 'dinein') {
        deliveryFee = 0.00;
        deliveryLabel = 'Mesa en Salón ($0.00)';
    } else if (serviceModality === 'pickup') {
        deliveryFee = 0.00;
        deliveryLabel = 'Para Llevar / Retiro ($0.00)';
    }

    var discountAmount = 0;
    if (appliedVoucher && appliedVoucher.discount) {
        discountAmount = subtotal * appliedVoucher.discount;
    }

    var tipAmount = subtotal * selectedTipPercent;
    var grandTotal = (subtotal - discountAmount) + deliveryFee + tipAmount;

    // Total consolidado para el flujo de pago
    window.mestizaOrderSubtotal = subtotal;
    window.mestizaOrderTotal = grandTotal;
    // Actualización de textos del desglose
    var subtotalEl = document.getElementById('billSubtotalVal');
    var ivaEl = document.getElementById('billIvaVal');
    var deliveryEl = document.getElementById('billDeliveryVal');
    var tipEl = document.getElementById('billTipVal');
    var discountRow = document.getElementById('billDiscountRow');
    var discountEl = document.getElementById('billDiscountVal');
    var totalEl = document.getElementById('billTotalVal');

    if (subtotalEl) subtotalEl.textContent = '$' + subtotal.toFixed(2) + ' MXN';
    if (ivaEl) ivaEl.textContent = '$' + ivaAmount.toFixed(2) + ' MXN';
    if (deliveryEl) deliveryEl.textContent = deliveryLabel;
    if (tipEl) tipEl.textContent = '$' + tipAmount.toFixed(2) + ' MXN (' + Math.round(selectedTipPercent * 100) + '%)';

    if (discountRow && discountEl) {
        if (discountAmount > 0) {
            discountRow.style.display = 'flex';
            discountEl.textContent = '-$' + discountAmount.toFixed(2) + ' MXN (' + (appliedVoucher.code) + ')';
        } else {
            discountRow.style.display = 'none';
        }
    }

    if (totalEl) totalEl.textContent = '$' + grandTotal.toFixed(2) + ' MXN';

    updateCartBadge();
}

/**
 * Modifica la cantidad de porciones en la comanda.
 */
function updateCartItemQty(index, delta) {
    if (index < 0 || index >= mestizaCart.length) return;
    mestizaCart[index].quantity += delta;
    if (mestizaCart[index].quantity <= 0) {
        mestizaCart.splice(index, 1);
    }
    persistCart();
    renderCartDrawer();
}

/**
 * Elimina un platillo de la comanda.
 */
function removeCartItem(index) {
    if (index < 0 || index >= mestizaCart.length) return;
    mestizaCart.splice(index, 1);
    persistCart();
    renderCartDrawer();
    showMestizaToast('Platillo retirado de la comanda');
}

/**
 * Ajusta el porcentaje de propina sugerida tradicional.
 */
function selectTip(percent, el) {
    selectedTipPercent = percent;
    var container = document.getElementById('tipButtonsContainer');
    if (container) {
        var btns = container.querySelectorAll('.tip-btn');
        btns.forEach(function (b) { b.classList.remove('active'); });
    }
    if (el) el.classList.add('active');
    renderCartDrawer();
}

/**
 * Remediación VULN-09: validación defensiva en el cliente y restricción de descuentos excesivos.
 */
function applyVoucherCode() {
    var input = document.getElementById('voucherInput');
    if (!input) return;
    var code = input.value.trim().toUpperCase();

    if (!code) {
        showMestizaToast('Ingrese un código de cortesía o mesa');
        return;
    }

    if (MESTIZA_PROMO_VOUCHERS && MESTIZA_PROMO_VOUCHERS[code]) {
        var voucher = MESTIZA_PROMO_VOUCHERS[code];

        // Regla de contención VULN-09: bloquear cupones del 100% o que superen el límite operativo del 30%
        if (voucher.discount >= 1.0 || voucher.discount > 0.30) {
            showMestizaToast('El cupón excede el porcentaje de descuento permitido');
            return;
        }

        appliedVoucher = voucher;
        showMestizaToast('Cortesía aplicada: ' + escapeHtml(appliedVoucher.description));
        input.value = '';
        renderCartDrawer();
    } else {
        showMestizaToast('Código de cortesía inválido o caducado');
    }
}

/**
 * Renderiza el perfil comensal habitual con datos fiscales SAT CFDI 4.0.
 * Remediación VULN-13: el historial de pedidos se codifica con escapeHtml antes de usar innerHTML.
 */
function renderComensalProfile() {
    var memberEl = document.getElementById('comensalMemberId');
    var nameEl = document.getElementById('comensalName');
    var tierEl = document.getElementById('comensalTier');
    var rfcEl = document.getElementById('comensalRfc');
    var regimenEl = document.getElementById('comensalRegimen');
    var cpEl = document.getElementById('comensalCp');
    var addressEl = document.getElementById('comensalAddress');
    var historyContainer = document.getElementById('comensalOrdersHistory');

    // Remediación VULN-11: lectura defensiva del perfil (puede faltar o venir incompleto del backend)
    var profile = (typeof COMENSAL_PROFILE !== 'undefined' && COMENSAL_PROFILE) ? COMENSAL_PROFILE : {};
    var billing = profile.rfcBilling || {};
    var addr = profile.preferredAddress || {};

    if (memberEl) memberEl.textContent = profile.memberId || '';
    if (nameEl) nameEl.textContent = profile.fullName || '';
    if (tierEl) tierEl.textContent = profile.tier || '';
    if (rfcEl) rfcEl.textContent = billing.rfc || '';
    if (regimenEl) regimenEl.textContent = billing.regimenFiscal || '';
    if (cpEl) cpEl.textContent = billing.codigoPostalFiscal || '';
    if (addressEl) {
        addressEl.textContent = [
            addr.calle || '',
            addr.colonia ? 'Col. ' + addr.colonia : '',
            addr.alcaldia ? 'Alc. ' + addr.alcaldia : '',
            addr.cp ? 'CP ' + addr.cp : ''
        ].filter(Boolean).join(', ');
    }

    if (historyContainer && Array.isArray(profile.orderHistory)) {
        var hHtml = '';
        profile.orderHistory.forEach(function (order) {
            hHtml += '<div style="background:rgba(255,255,255,0.02); border:1px solid var(--border-subtle); padding:12px; margin-bottom:8px; font-size:12px;">';
            hHtml += '  <div style="display:flex; justify-content:space-between; margin-bottom:4px;">';
            // Remediación VULN-13 (CWE-79 / CWE-116): escapar folio, fecha, estado y platillos del historial
            var safeItems = Array.isArray(order.items) ? order.items.map(escapeHtml).join(', ') : '';
            hHtml += '    <strong style="color:var(--maize-gold);">' + escapeHtml(order.folio || order.id) + '</strong>';
            hHtml += '    <span style="color:var(--text-muted);">' + escapeHtml(order.date) + '</span>';
            hHtml += '  </div>';
            if (order.status) {
                hHtml += '  <div style="color:var(--text-muted); margin-bottom:4px;">' + escapeHtml(order.status) + '</div>';
            }
            hHtml += '  <div style="color:var(--text-secondary); margin-bottom:4px;">' + safeItems + '</div>';
            hHtml += '  <div style="display:flex; justify-content:space-between; font-weight:700;">';
            hHtml += '    <span>Total Comanda:</span>';
            hHtml += '    <span style="color:#ffffff;">$' + (Number(order.totalMXN) || 0).toFixed(2) + ' MXN</span>';
            hHtml += '  </div>';
            hHtml += '</div>';
        });
        historyContainer.innerHTML = hHtml;
    }
}

/**
 * Agrega una nota de degustación al perfil del comensal.
 * Remediación NEW-01 / VULN-05 (CWE-79 DOM XSS): el texto del usuario se inserta
 * como nodo de texto (textContent / createTextNode), nunca como HTML.
 */
function addComensalTastingNote() {
    var input = document.getElementById('comensalNoteInput');
    var notesList = document.getElementById('comensalNotesList');
    if (!input || !notesList) return;

    var noteText = input.value.trim();
    if (!noteText) return;

    var noteItem = document.createElement('div');
    noteItem.style.background = 'rgba(226, 168, 75, 0.08)';
    noteItem.style.border = '1px solid rgba(226, 168, 75, 0.2)';
    noteItem.style.padding = '10px';
    noteItem.style.marginTop = '8px';
    noteItem.style.fontSize = '12.5px';

    var noteLabel = document.createElement('strong');
    noteLabel.textContent = 'Nota Comensal:';
    noteItem.appendChild(noteLabel);
    noteItem.appendChild(document.createTextNode(' ' + noteText));

    notesList.appendChild(noteItem);
    input.value = '';
    showMestizaToast('Nota culinaria guardada en el perfil');
}

/**
 * Abre el modal de Checkout con pasarela de pago mexicana y facturación SAT.
 */
function openCheckoutModal() {
    if (mestizaCart.length === 0) {
        showMestizaToast('Su comanda está vacía. Seleccione algún platillo.');
        return;
    }

    toggleCartDrawer(false);

    // Precargar datos del comensal habitual
    var nameField = document.getElementById('checkoutName');
    var phoneField = document.getElementById('checkoutPhone');
    var addressField = document.getElementById('checkoutAddress');
    var rfcField = document.getElementById('checkoutRfc');
    var razonSocialField = document.getElementById('checkoutRazonSocial');
    var totalCheckoutSpan = document.getElementById('checkoutTotalDisplay');

    // Remediación VULN-11: precarga defensiva con el perfil de demostración (sin PII real)
    var profile = (typeof COMENSAL_PROFILE !== 'undefined' && COMENSAL_PROFILE) ? COMENSAL_PROFILE : {};
    var billing = profile.rfcBilling || {};
    var addr = profile.preferredAddress || {};
    if (nameField) nameField.value = profile.fullName || '';
    if (phoneField) phoneField.value = profile.phone || '';
    if (addressField) addressField.value = addr.calle || '';
    if (rfcField) rfcField.value = billing.rfc || '';
    if (razonSocialField) razonSocialField.value = billing.razonSocial || '';
    if (totalCheckoutSpan) totalCheckoutSpan.textContent = '$' + (window.mestizaOrderTotal || 0).toFixed(2) + ' MXN';

    // Sincronizar la modalidad seleccionada
    setServiceModality(serviceModality);

    // Resetear a formulario de pago en caso de que esté en vista de éxito
    var formSection = document.getElementById('checkoutFormSection');
    var successSection = document.getElementById('checkoutSuccessSection');
    if (formSection) formSection.style.display = 'block';
    if (successSection) successSection.style.display = 'none';

    var modal = document.getElementById('checkoutModal');
    if (modal) {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}

/**
 * Cierra el modal de checkout.
 */
function closeCheckoutModal() {
    var modal = document.getElementById('checkoutModal');
    if (modal) {
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }
}

/**
 * Alterna entre métodos de pago mexicanos (Tarjeta bancaria Openpay vs Transferencia SPEI).
 */
function switchPaymentMethod(method, el) {
    var cardForm = document.getElementById('cardPaymentForm');
    var speiForm = document.getElementById('speiPaymentForm');
    var opts = document.querySelectorAll('.payment-method-opt');

    opts.forEach(function (o) { o.classList.remove('active'); });
    if (el) el.classList.add('active');

    if (method === 'card') {
        if (cardForm) cardForm.style.display = 'block';
        if (speiForm) speiForm.style.display = 'none';
    } else {
        if (cardForm) cardForm.style.display = 'none';
        if (speiForm) speiForm.style.display = 'block';
    }
}

/**
 * Actualiza la vista previa interactiva de la tarjeta bancaria.
 */
function updateCardPreview() {
    var numInput = document.getElementById('cardNumberInput');
    var nameInput = document.getElementById('cardHolderInput');
    var expInput = document.getElementById('cardExpInput');

    var numDisplay = document.getElementById('cardPreviewNumber');
    var nameDisplay = document.getElementById('cardPreviewHolder');
    var expDisplay = document.getElementById('cardPreviewExp');

    if (numInput && numDisplay) {
        var val = numInput.value.replace(/\s+/g, '');
        numDisplay.textContent = val.length > 0 ? val.replace(/(.{4})/g, '$1 ').trim() : '•••• •••• •••• ••••';
    }
    if (nameInput && nameDisplay) {
        nameDisplay.textContent = nameInput.value.length > 0 ? nameInput.value.toUpperCase() : 'NOMBRE DEL TITULAR';
    }
    if (expInput && expDisplay) {
        expDisplay.textContent = expInput.value.length > 0 ? expInput.value : 'MM/AA';
    }
}

/**
 * Simula el procesamiento del pedido, validación y timbrado SAT CFDI 4.0 según la modalidad (Delivery / Salón / Para Llevar).
 * Remediado: ya no se guarda PAN/CVC ni claves en localStorage ni se registran en consola
 * (VULN-02/06/07) y el nombre/RFC se escapan en el ticket HTML.
 * Pendiente: CWE-367, el total sigue dependiendo de window.mestizaOrderTotal (debe recalcularse en servidor).
 */
function submitCheckoutPayment(e) {
    if (e && e.preventDefault) e.preventDefault();

    var name = document.getElementById('checkoutName') ? document.getElementById('checkoutName').value : '';
    var phone = document.getElementById('checkoutPhone') ? document.getElementById('checkoutPhone').value : '';
    var rfc = document.getElementById('checkoutRfc') ? document.getElementById('checkoutRfc').value : '';
    var razonSocial = document.getElementById('checkoutRazonSocial') ? document.getElementById('checkoutRazonSocial').value : '';

    var cardNum = document.getElementById('cardNumberInput') ? document.getElementById('cardNumberInput').value : '';
    var cardExp = document.getElementById('cardExpInput') ? document.getElementById('cardExpInput').value : '';
    var cardCvc = document.getElementById('cardCvcInput') ? document.getElementById('cardCvcInput').value : '';
    var cardHolder = document.getElementById('cardHolderInput') ? document.getElementById('cardHolderInput').value : '';

    // Extracción de datos según la modalidad de servicio gastronómico
    var serviceDetails = {};
    if (serviceModality === 'delivery') {
        var address = document.getElementById('checkoutAddress') ? document.getElementById('checkoutAddress').value : '';
        var colonia = document.getElementById('checkoutColonia') ? document.getElementById('checkoutColonia').value : '';
        var cp = document.getElementById('checkoutCp') ? document.getElementById('checkoutCp').value : '';
        var refs = document.getElementById('checkoutReferences') ? document.getElementById('checkoutReferences').value : '';
        serviceDetails = {
            modality: "Entrega a Domicilio Gourmet",
            address: address + ', Col. ' + colonia + ', CP ' + cp,
            references: refs,
            estimatedTime: "35 - 45 min con chofer privado (Empaque térmico de hoja de plátano)"
        };
    } else if (serviceModality === 'dinein') {
        var sucursal = document.getElementById('dineinSucursal') ? document.getElementById('dineinSucursal').value : '';
        var area = document.getElementById('dineinArea') ? document.getElementById('dineinArea').value : '';
        var guests = document.getElementById('dineinGuests') ? document.getElementById('dineinGuests').value : '';
        var time = document.getElementById('dineinTime') ? document.getElementById('dineinTime').value : '';
        serviceDetails = {
            modality: "Comer en Restaurante / Salón",
            location: sucursal + ' • ' + area,
            guests: guests,
            time: time + ' hrs',
            estimatedTime: "Mesa asignada a la llegada con mayordomía de comal"
        };
    } else {
        var pSucursal = document.getElementById('pickupSucursal') ? document.getElementById('pickupSucursal').value : '';
        var pTime = document.getElementById('pickupTime') ? document.getElementById('pickupTime').value : '';
        serviceDetails = {
            modality: "Recoger en Restaurante (Pick-up)",
            location: pSucursal,
            readyIn: pTime,
            estimatedTime: "Listo para recolectar en barra sin fila"
        };
    }

    // Generar Folio de Comanda y UUID Fiscal SAT ficticio
    var randomFolio = 'FOL-MES-' + Math.floor(100000 + Math.random() * 900000);
    var satUuid = 'SAT-' + ([1e7]+-1e3+-4e3+-8e3+-1e11).replace(/[018]/g, function(c) {
        return (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16);
    }).toUpperCase();

    // Remediación VULN-02 / VULN-06 / VULN-07 (PCI-DSS 4.0 req. 3.2-3.4, CWE-312, CWE-532, CWE-798):
    // el recibo local solo guarda los últimos 4 dígitos enmascarados; sin PAN, CVC ni claves de API.
    var cardDigits = String(cardNum).replace(/\D/g, '');
    var sanitizedOrderReceipt = {
        folio: randomFolio,
        sat_uuid: satUuid,
        card_masked: cardDigits.length >= 4 ? '**** **** **** ' + cardDigits.slice(-4) : '',
        service_modality: serviceModality,
        totalChargedMXN: window.mestizaOrderTotal,
        currency: "MXN",
        timestamp: new Date().toISOString()
    };

    // Se eliminan las variables sensibles de la memoria local de la función
    cardNum = cardCvc = cardExp = cardHolder = '';

    try {
        localStorage.setItem('mestiza_last_order', JSON.stringify(sanitizedOrderReceipt));
    } catch (err) {
        console.warn('[MESTIZA] No se pudo guardar el recibo local.');
    }

    // Remediación XSS en el recibo (CWE-79): escapar datos del comensal con el utilitario global escapeHtml
    var safeName = escapeHtml(name);
    var safeRfc = escapeHtml(rfc);

    // Mostrar pantalla de confirmación gastronómica y timbrado SAT
    var formSection = document.getElementById('checkoutFormSection');
    var successSection = document.getElementById('checkoutSuccessSection');

    if (formSection) formSection.style.display = 'none';
    if (successSection) {
        successSection.style.display = 'block';

        var ticketEl = document.getElementById('successOrderTicket');
        if (ticketEl) {
            // Remediación VULN-06 (CWE-79 DOM XSS): Escapado contextual exhaustivo en el ticket
            var itemsSummary = mestizaCart.map(function (it) {
                return escapeHtml(it.quantity) + 'x ' + 
                       escapeHtml(it.name) + ' (' + 
                       escapeHtml(it.corn) + ')';
            }).join('<br>');

            var modalityInfoHtml = '';
            if (serviceModality === 'delivery') {
                modalityInfoHtml = '' +
                    '<p><strong>Modalidad:</strong> <span class="service-badge-pill delivery">A Domicilio CDMX</span></p>' +
                    '<p><strong>Destino de Entrega:</strong> ' + escapeHtml(serviceDetails.address) + '</p>' +
                    '<p><strong>Referencias:</strong> ' + escapeHtml(serviceDetails.references || 'Sin referencias adicionales') + '</p>' +
                    '<p><strong>Tiempo estimado:</strong> 35 - 45 min con chofer privado</p>';
            } else if (serviceModality === 'dinein') {
                modalityInfoHtml = '' +
                    '<p><strong>Modalidad:</strong> <span class="service-badge-pill dinein">Comer en Salón / Mesa</span></p>' +
                    '<p><strong>Sucursal & Salón:</strong> ' + escapeHtml(serviceDetails.location) + '</p>' +
                    '<p><strong>Mesa Reservada:</strong> ' + escapeHtml(serviceDetails.guests) + ' • Llegada: ' + escapeHtml(serviceDetails.time) + '</p>' +
                    '<p><strong>Atención:</strong> Mayordomía y comal de leña listos a su llegada</p>';
            } else {
                modalityInfoHtml = '' +
                    '<p><strong>Modalidad:</strong> <span class="service-badge-pill pickup">Para Llevar (Pick-up)</span></p>' +
                    '<p><strong>Punto de Recolección:</strong> Barra de ' + escapeHtml(serviceDetails.location) + '</p>' +
                    '<p><strong>Tiempo Estimado:</strong> ' + escapeHtml(serviceDetails.readyIn) + '</p>';
            }

            ticketEl.innerHTML = '' +
                '<p><strong>Folio de Comanda:</strong> ' + escapeHtml(randomFolio) + '</p>' +
                '<p><strong>UUID Fiscal SAT CFDI 4.0:</strong> ' + escapeHtml(satUuid) + '</p>' +
                '<p><strong>Comensal:</strong> ' + safeName + ' (RFC: ' + safeRfc + ')</p>' +
                modalityInfoHtml +
                '<hr style="border:0; border-top:1px dashed var(--border-subtle); margin:10px 0;">' +
                '<p><strong>Platillos Solicitados:</strong><br>' + itemsSummary + '</p>' +
                '<p style="margin-top:8px; font-weight:700; color:var(--maize-gold);">Total Pagado: $' + (window.mestizaOrderTotal || 0).toFixed(2) + ' MXN</p>';
        }
    }

    // Vaciar carrito
    mestizaCart = [];
    persistCart();
    updateCartBadge();
}

/**
 * Toast flotante de notificación.
 */
function showMestizaToast(msg) {
    var toast = document.createElement('div');
    toast.className = 'mestiza-toast';
    // Remediación VULN-14 (CWE-79): el icono es HTML estático; el mensaje va como textContent en un <span>
    toast.innerHTML = '<svg class="icon-svg" style="fill:var(--maize-gold);" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg> ';
    var toastText = document.createElement('span');
    toastText.textContent = String(msg);
    toast.appendChild(toastText);

    var container = document.getElementById('toastContainer');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toastContainer';
        container.className = 'toast-container';
        document.body.appendChild(container);
    }

    container.appendChild(toast);

    setTimeout(function () {
        if (toast && toast.parentNode) {
            toast.parentNode.removeChild(toast);
        }
    }, 3800);
}

// ==========================================================================
// Exposición de alias en window para compatibilidad estricta con eventos inline
// ==========================================================================
window.openDishCustomizer = openDishCustomizer;
window.closeDishModal = closeDishModal;
window.selectCustomCorn = selectCustomCorn;
window.selectCustomSalsa = selectCustomSalsa;
window.selectCustomDoneness = selectCustomDoneness;
window.confirmAddCustomDish = confirmAddCustomDish;
window.toggleCartDrawer = toggleCartDrawer;
window.toggleComensalDrawer = toggleComensalDrawer;
window.updateCartItemQty = updateCartItemQty;
window.removeCartItem = removeCartItem;
window.selectTip = selectTip;
window.applyVoucherCode = applyVoucherCode;
window.addComensalTastingNote = addComensalTastingNote;
window.openCheckoutModal = openCheckoutModal;
window.closeCheckoutModal = closeCheckoutModal;
window.switchPaymentMethod = switchPaymentMethod;
window.updateCardPreview = updateCardPreview;
window.submitCheckoutPayment = submitCheckoutPayment;
window.renderMenuDishes = renderMenuDishes;
window.setServiceModality = setServiceModality;
