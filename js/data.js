/**
 * @fileoverview Catálogo gastronómico de alta cocina mexicana, maíces criollos y maridajes ancestrales.
 * Plataforma: MESTIZA — Cocina Mexicana de Origen & Maíces Criollos.
 * Incorpora especificaciones de milpa, nixtamalización, niveles de picante y credenciales de pasarela Openpay / SAT CFDI 4.0.
 * Precios expresados estrictamente en Pesos Mexicanos (MXN).
 * @author Mestiza Gastronomy & Engineering Group CDMX
 * @version 5.2.0
 */

/**
 * Remediación VULN-16 (CWE-1061 / CWE-471): congela recursivamente los diccionarios
 * estáticos para que no puedan alterarse desde la consola ni desde otro script.
 */
function deepFreeze(obj) {
    if (obj && typeof obj === 'object' && !Object.isFrozen(obj)) {
        Object.getOwnPropertyNames(obj).forEach(function (key) {
            deepFreeze(obj[key]);
        });
        Object.freeze(obj);
    }
    return obj;
}

// Configuración general del restaurante, pasarela de pago mexicana e impuestos SAT (CWE-798)
const MESTIZA_CONFIG = deepFreeze({
    RESTAURANT_NAME: "MESTIZA",
    RESTAURANT_SLOGAN: "Cocina de Origen & Maíces Criollos",
    LOCATION: "Polanco & Roma Norte, Ciudad de México (CDMX)",
    LOCATIONS: [
        { id: "polanco", name: "Mestiza Polanco", address: "Tennyson 117, Polanco IV Sección, Miguel Hidalgo, CDMX", phone: "+52 55 5410 8820" },
        { id: "roma", name: "Mestiza Roma Norte", address: "Colima 220, Cuauhtémoc, CDMX", phone: "+52 55 5410 8821" }
    ],
    DINING_AREAS: [
        "Salón Principal del Molino",
        "Terraza de Maíces Nativos",
        "Barra de Humo y Brasas de Encino",
        "Mesa Privada del Chef (Cava Subterránea)"
    ],
    CURRENCY_SYMBOL: "$",
    CURRENCY_CODE: "MXN",
    TAX_RATE_IVA: 0.16, // IVA general de México 16%
    DELIVERY_FEE: 65.00, // Envío gourmet en empaque biodegradables de bagazo de agave ($65 MXN)
    FREE_DELIVERY_THRESHOLD: 800.00, // Envío gratis a partir de $800 MXN
    SUGGESTED_TIP_PERCENT: 0.15, // Propina sugerida 15%
    // Remediación VULN-01 (CWE-798 / CWE-540 / PCI DSS 3.6.1):
        // Neutralización de llaves privadas en cliente. Las operaciones críticas de cobro y
        // timbrado fiscal SAT se delegan a un servicio backend autenticado.
        PAYMENT_GATEWAY: {
            PROVIDER: "Openpay México (Simulado)",
            ENVIRONMENT: "sandbox",
            PUBLIC_KEY: "pk_test_placeholder_client_only",
            API_ENDPOINT: "/api/v1/payments/process"
        },
        RESTAURANT_RFC: "MES190412H88"
});

// Cupones de descuento comercial (Remediación VULN-09: retiro de CORTESIA100)
const MESTIZA_PROMO_VOUCHERS = deepFreeze({
    "MAIZ10": {
        code: "MAIZ10",
        discount: 0.10,
        description: "10% de cortesía en su primera comanda"
    },
    "POLANCO20": {
        code: "POLANCO20",
        discount: 0.20,
        description: "20% de descuento para socios de la Mesa de Honor"
    }
});

// Perfil de demostración del comensal (CWE-1061)
// Remediación VULN-11 (CWE-359 / CWE-540): sin PII ni datos fiscales reales en el cliente.
// El perfil real debe servirse desde el backend tras autenticación.
const COMENSAL_PROFILE = deepFreeze({
    memberId: "MES-DEMO-000000",
    fullName: "Comensal Invitado",
    tier: "Comensal Invitado",
    email: "invitado@mestiza.local",
    phone: "+52 55 0000 0000",
    rfcBilling: {
        rfc: "XAXX010101000",
        razonSocial: "Público en General",
        regimenFiscal: "616 - Sin obligaciones fiscales",
        codigoPostalFiscal: "00000",
        usoCFDI: "S01 - Sin efectos fiscales"
    },
    preferredAddress: {
        calle: "Calle de Demostración 100",
        colonia: "Centro",
        alcaldia: "Cuauhtémoc",
        cp: "00000"
    },
    defaultDeliveryAddress: {
        street: "Calle de Demostración 100",
        colonia: "Centro, Cuauhtémoc",
        city: "Ciudad de México",
        postalCode: "00000",
        reference: "Referencia de demostración"
    },
    tastingPreferences: "Tortillas exclusivamente de maíz azul nativo de Tehuacán. Salsas tatemadas en molcajete de piedra volcánica.",
    savedCards: [],
    orderHistory: [
        {
            folio: "FOL-MES-941088",
            date: "24 Septiembre 2026",
            modality: "Comer en Salón • Mesa 12",
            items: ["Mole Negro Oaxaqueño (2)", "Tacos de Rib Eye con Tuétano (1)"],
            totalMXN: 1600.00
        },
        {
            folio: "FOL-MES-882194",
            date: "10 Agosto 2026",
            modality: "Entrega a Domicilio Gourmet",
            items: ["Aguachile Verde de Sinaloa (2)", "Guacamole con Chapulines (1)"],
            totalMXN: 1015.00
        }
    ],
    pastOrders: [
        {
            orderId: "MES-ORD-9410",
            date: "24 Septiembre 2026",
            summary: "Mole Negro Oaxaqueño (2) + Tacos de Rib Eye con Tuétano (1)",
            totalMXN: 1600.00,
            status: "Entregado • Facturado SAT"
        },
        {
            orderId: "MES-ORD-8821",
            date: "10 Agosto 2026",
            summary: "Aguachile Verde de Sinaloa (2) + Guacamole con Chapulines (1)",
            totalMXN: 1015.00,
            status: "Entregado • Facturado SAT"
        }
    ]
});

// Catálogo de 12 platillos y creaciones de alta cocina mexicana (Precios en MXN e imágenes locales exactas)
const DISHES_CATALOG = deepFreeze([
    {
        id: "1",
        name: "Tacos al Pastor Tradicional con Piña Asada",
        title: "Tacos al Pastor Tradicional con Piña Asada",
        category: "tacos",
        categoryLabel: "Tacos de Maíz Criollo",
        region: "CDMX / Puebla",
        origin: "Ciudad de México / Puebla",
        portion: "Orden de 4 tacos con piña miel y cilantro",
        preparationTime: "25 min",
        priceMXN: 265.00,
        badge: "Clásico de la Casa",
        cornType: "Maíz Chalqueño Amarillo",
        spiceLevel: 2,
        spicyLevel: "Medio (Salsa Morita)",
        image: "images/tacos_al_pastor.jpg",
        rating: 98,
        description: "Cabeza de lomo de cerdo marinada durante 36 horas en adobo de axiote de Yucatán, chiles guajillo y especias de la milpa. Cocinado al carbón de encino, servido en tortillas de maíz criollo nixtamalizado a mano con piña miel asada, cebolla criolla y cilantro fino.",
        ingredients: ["Lomo de cerdo en adobo tradicional", "Tortillas de maíz amarillo de Tlaxcala", "Piña miel tatemada", "Cilantro criollo", "Cebolla blanca picada", "Salsa de chile morita al molcajete"],
        pairingSuggestion: "Mezcal Tobalá Silvestre 45° o Cerveza Artesanal Clara",
        pairingRecommendation: "Mezcal Tobalá Silvestre 45° o Cerveza Artesanal Clara",
        chefNote: "Servido en orden de 4 piezas con limones concoleros recién cortados.",
        customOptions: {
            cornVarieties: ["Maíz Chalqueño Amarillo", "Maíz Azul de Milpa Alta", "Maíz Cacahuazintle Blanco"],
            salsas: ["Salsa de Chile Morita Tatemada (Media)", "Salsa Habanero con Piña (Picante)", "Salsa Verde Cruda de Tomatillo (Suave)"],
            doneness: ["Carne Bien Dorada al Pastor", "Término Tradicional Jugoso"]
        }
    },
    {
        id: "2",
        name: "Tacos de Rib Eye con Tuétano a las Brasas",
        title: "Tacos de Rib Eye con Tuétano a las Brasas",
        category: "tacos",
        categoryLabel: "Tacos de Maíz Criollo",
        region: "Sonora / Monterrey",
        origin: "Sonora / Monterrey",
        portion: "Orden de 3 tacos grandes con canoa de tuétano",
        preparationTime: "30 min",
        priceMXN: 440.00,
        badge: "Especialidad de Brasa",
        cornType: "Maíz Azul de Milpa Alta",
        spiceLevel: 1,
        spicyLevel: "Suave a Elección",
        image: "images/tacos_ribeye_tuetano.jpg",
        rating: 99,
        description: "Corte de Rib Eye prime marinado en flor de sal de Colima y sellado a fuego vivo de leña de mezquite. Acompañado de canoa de tuétano rostizado con sal de grano, aguacate criollo y salsa de chile serrano tatemado.",
        ingredients: ["Rib Eye sonorense calidad Prime (250g)", "Canoa de tuétano de res a la brasa", "Tortillas calientes de maíz azul", "Cebollas cambray caramelizadas", "Chiles toreados"],
        pairingSuggestion: "Vino Tinto Gran Reserva del Valle de Guadalupe (Cabernet/Nebbiolo)",
        pairingRecommendation: "Vino Tinto Gran Reserva del Valle de Guadalupe (Cabernet/Nebbiolo)",
        chefNote: "El comensal baña la carne con el tuétano burbujeante directo de la canoa.",
        customOptions: {
            cornVarieties: ["Maíz Azul de Milpa Alta", "Maíz Chalqueño Amarillo", "Maíz Conico Rojo"],
            salsas: ["Salsa Serrana Asada (Media)", "Salsa de Chile Chiltepín Sonorense (Brava)", "Salsa Molcajeteada Clásica (Suave)"],
            doneness: ["Término Medio (Recomendado)", "Tres Cuartos Jugoso", "Bien Cocido a las Brasas"]
        }
    },
    {
        id: "3",
        name: "Tacos de Barbacoa de Borrego en Penca de Maguey",
        title: "Tacos de Barbacoa de Borrego en Penca de Maguey",
        category: "tacos",
        categoryLabel: "Tacos de Maíz Criollo",
        region: "Valle del Mezquital, Hidalgo",
        origin: "Valle del Mezquital, Hidalgo",
        portion: "Orden de 3 tacos servidos con taza de consomé de olla",
        preparationTime: "20 min",
        priceMXN: 320.00,
        badge: "Horno de Tierra",
        cornType: "Maíz Chalqueño Amarillo",
        spiceLevel: 2,
        spicyLevel: "Salsa Borracha al Pulque",
        image: "images/tacos_barbacoa.jpg",
        rating: 97,
        description: "Carne tierna de borrego cocinada a fuego lento durante 14 horas envuelta en pencas de maguey en fosa subterránea con piedras de río calientes. Deshebrada jugosa, servida con consomé caliente perfumado con garbanzos y epazote.",
        ingredients: ["Borrego cocinado en pozo de leña", "Pencas de maguey asadas", "Consomé de barbacoa tradicional", "Salsa borracha con pulque de Apan", "Tortillas hechas al comal"],
        pairingSuggestion: "Pulque curado de apio o Mezcal Espadín de Oaxaca",
        pairingRecommendation: "Pulque curado de apio o Mezcal Espadín de Oaxaca",
        chefNote: "Incluye una taza de consomé espeso de olla de barro con hierbabuena.",
        customOptions: {
            cornVarieties: ["Maíz Chalqueño Amarillo", "Maíz Azul de Milpa Alta"],
            salsas: ["Salsa Borracha al Pulque Hidalgo (Media)", "Salsa Verde Tatemada con Cilantro (Suave)", "Salsa de Chile Pasilla con Ajo Asado"],
            doneness: ["Maciza Tierna", "Surtida Tradicional (Maciza y Espaldilla)"]
        }
    },
    {
        id: "4",
        name: "Mole Negro Oaxaqueño con Pato Confitado",
        title: "Mole Negro Oaxaqueño con Pato Confitado",
        category: "moles",
        categoryLabel: "Tradición y Molino Ancestral",
        region: "Valles Centrales, Oaxaca",
        origin: "Valles Centrales, Oaxaca",
        portion: "Plato principal con pierna-muslo de pato y arroz a la cazuela",
        preparationTime: "35 min",
        priceMXN: 580.00,
        badge: "Herencia del Metate",
        cornType: "Tortillas de Maíz Amarillo de Juchitán",
        spiceLevel: 2,
        spicyLevel: "Aterciopelado y Complejo",
        image: "images/mole_negro_oaxaqueno.jpg",
        rating: 100,
        description: "Nuestra salsa madre de 38 ingredientes, incluyendo chiles chilhuacle negro, mulato y pasilla oaxaqueño tatemados hasta el punto exacto, cacao de metate de Soconusco, plátano macho, pasas, ajonjolí y hierba santa. Servido sobre pierna y muslo de pato confitado.",
        ingredients: ["Pato de granja confitado lentamente", "Pasta de mole negro artesanal", "Semillas de ajonjolí tostado", "Arroz rojo a la mexicana", "Plátano macho frito"],
        pairingSuggestion: "Mezcal Añejo en barrica de roble o Cerveza Porter con notas de cacao",
        pairingRecommendation: "Mezcal Añejo en barrica de roble o Cerveza Porter con notas de cacao",
        chefNote: "Receta transmitida por la Maestra Cocinera de Zaachila, Oaxaca.",
        customOptions: {
            cornVarieties: ["Maíz Amarillo de Juchitán", "Maíz Azul de Milpa Alta"],
            salsas: ["Salsa de Chile Pasilla Oaxaqueño (Cortesía)", "Sin Salsa Adicional (Mole Equilibrado)"],
            doneness: ["Confitado Deshuesable (35 min)"]
        }
    },
    {
        id: "5",
        name: "Enchiladas de Mole Poblano Artesanal",
        title: "Enchiladas de Mole Poblano Artesanal",
        category: "moles",
        categoryLabel: "Tradición y Molino Ancestral",
        region: "Puebla de los Ángeles",
        origin: "Puebla de los Ángeles",
        portion: "Orden de 3 enchiladas con pechuga de pollo orgánico",
        preparationTime: "25 min",
        priceMXN: 340.00,
        badge: "Receta Conventual",
        cornType: "Maíz Blanco Criollo",
        spiceLevel: 1,
        spicyLevel: "Equilibrado Dulce y Especiado",
        image: "images/enchiladas_mole_poblano.jpg",
        rating: 96,
        description: "Tres enchiladas de maíz blanco criollo rellenas de pechuga de pollo deshebrada de rancho, bañadas con generoso mole poblano de convento, espolvoreadas con ajonjolí dorado, queso añejo de Zacatlán y crema de rancho ácida.",
        ingredients: ["Tortillas recién salidas del comal", "Pechuga de pollo orgánico", "Mole poblano de almendras y chocolate", "Queso añejo desmoronado", "Aros de cebolla morada"],
        pairingSuggestion: "Agua fresca de horchata con canela y nuez o Vino Blanco Chardonnay",
        pairingRecommendation: "Agua fresca de horchata con canela y nuez o Vino Blanco Chardonnay",
        chefNote: "El mole se reposa 48 horas antes del servicio para armonizar sus notas tostadas.",
        customOptions: {
            cornVarieties: ["Maíz Blanco Criollo", "Maíz Azul de Milpa Alta"],
            salsas: ["Mole Dulce y Especiado Tradicional", "Mole con Toque Extra de Chile Poblano Seco"],
            doneness: ["Pollo Orgánico de Rancho Deshebrado", "Opción Vegetariana: Plátano Macho y Queso de Cuadro"]
        }
    },
    {
        id: "6",
        name: "Cochinita Pibil al Horno de Tierra",
        title: "Cochinita Pibil al Horno de Tierra",
        category: "moles",
        categoryLabel: "Tradición y Molino Ancestral",
        region: "Mérida, Yucatán",
        origin: "Mérida, Yucatán",
        portion: "Plato de 300g con cebolla morada con habanero y frijoles colados",
        preparationTime: "25 min",
        priceMXN: 390.00,
        badge: "Receta Maya Auténtica",
        cornType: "Maíz Amarillo de Yucatán",
        spiceLevel: 2,
        spicyLevel: "Acompañado de Salsa Xnipek Picante",
        image: "images/cochinita_pibil.jpg",
        rating: 98,
        description: "Carne de lechón yucateco adobada con pasta de achiote artesanal molido en piedra, naranja agria criolla y orégano de monte. Envuelto en hojas de plátano soasadas y horneado lentamente hasta deshacerse al toque del tenedor.",
        ingredients: ["Carne de cerdo pelón yucateco", "Achiote natural sin conservadores", "Jugo de naranja agria de huerto", "Hojas de plátano aromáticas", "Cebolla morada encurtida con habanero"],
        pairingSuggestion: "Cerveza de estilo Vienna o Cóctel Margarita con licor Anís Xtabentún",
        pairingRecommendation: "Cerveza de estilo Vienna o Cóctel Margarita con licor Anís Xtabentún",
        chefNote: "Servido con frijoles negros colados refritos en manteca fresca y salsa Xnipek.",
        customOptions: {
            cornVarieties: ["Maíz Amarillo de Yucatán", "Maíz Blanco Nixtamalizado"],
            salsas: ["Salsa Xnipek de Habanero y Naranja Agria (Brava)", "Salsa de Chile Güero Tatemado (Suave)"],
            doneness: ["Lechón Deshebrado Jugoso al Horno Maya"]
        }
    },
    {
        id: "7",
        name: "Guacamole Rústico en Molcajete con Chapulines",
        title: "Guacamole Rústico en Molcajete con Chapulines",
        category: "entradas",
        categoryLabel: "Entradas & Maíces de la Milpa",
        region: "Michoacán / Oaxaca",
        origin: "Michoacán / Oaxaca",
        portion: "Molcajete de piedra volcánica para 2 a 3 personas",
        preparationTime: "15 min",
        priceMXN: 245.00,
        badge: "Piedra Volcánica",
        cornType: "Totopos de Maíz Azul y Amarillo",
        spiceLevel: 1,
        spicyLevel: "Serrano Picado al Gusto",
        image: "images/guacamole_molcajete.jpg",
        rating: 97,
        description: "Aguacate Hass de Uruapan majado al momento en molcajete de lava de San Salvador el Seco con sal de mar de Celestún, chile serrano verde, jitomate guaje, cebolla y hojas de cilantro. Coronado con chapulines tostados al comal con ajo y limón.",
        ingredients: ["Aguacate Hass maduro de Michoacán", "Chapulines oaxaqueños al mojo de ajo", "Jitomate bola y cebolla fina", "Cilantro recién cortado", "Totopos gruesos de maíz azul y amarillo"],
        pairingSuggestion: "Cerveza Artesanal Lager bien fría o Tequila Blanco Derecho",
        pairingRecommendation: "Cerveza Artesanal Lager bien fría o Tequila Blanco Derecho",
        chefNote: "Los chapulines pueden servirse por separado en cazuela de barro si el comensal lo prefiere.",
        customOptions: {
            cornVarieties: ["Totopos Mixtos Maíz Azul y Amarillo", "Solo Totopos de Maíz Azul Criollo"],
            salsas: ["Chile Serrano Verde Picado", "Sin Chile (Picante Cero)", "Habanero Asado Adicional"],
            doneness: ["Chapulines Integrados al Molcajete", "Chapulines Servidos Aparte en Cazuelita"]
        }
    },
    {
        id: "8",
        name: "Tlayuda Oaxaqueña con Tasajo y Quesillo",
        title: "Tlayuda Oaxaqueña con Tasajo y Quesillo",
        category: "entradas",
        categoryLabel: "Entradas & Maíces de la Milpa",
        region: "Valles Centrales de Oaxaca",
        origin: "Valles Centrales de Oaxaca",
        portion: "Tlayuda completa de 30 cm servida doblada o abierta",
        preparationTime: "20 min",
        priceMXN: 310.00,
        badge: "Maíz de 30 cm",
        cornType: "Maíz Blanco Oaxaqueño",
        spiceLevel: 2,
        spicyLevel: "Salsa de Chile Pasilla Oaxaqueño",
        image: "images/tlayuda_oaxaquena.jpg",
        rating: 95,
        description: "Enorme tortilla de maíz blanco dorado de 30 centímetros untada con asiento de chicharrón de cazuela, pasta de frijol negro perfumado con hoja de aguacate, generosa hebra de quesillo artesanal de Etla y tasajo de res asado al carbón.",
        ingredients: ["Tortilla tlayuda de comal oaxaqueño", "Asiento de chicharrón", "Frijoles negros con hoja de aguacate", "Quesillo deshebrado de Oaxaca", "Tasajo de res y cecina enchilada"],
        pairingSuggestion: "Mezcal Cuishe de campo con rodaja de naranja agria",
        pairingRecommendation: "Mezcal Cuishe de campo con rodaja de naranja agria",
        chefNote: "Servida doblada a la mitad y crujiente sobre canasta de mimbre tradicional.",
        customOptions: {
            cornVarieties: ["Tortilla Tlayuda de Maíz Blanco Ancestral"],
            salsas: ["Salsa de Chile Pasilla Oaxaqueño (Media)", "Salsa de Chile de Árbol con Cacahuate (Brava)"],
            doneness: ["Con Tasajo de Res Asado", "Mixta: Tasajo de Res y Cecina Enchilada", "Vegetariana (Solo Quesillo y Aguacate)"]
        }
    },
    {
        id: "9",
        name: "Aguachile Verde de Camarón de Sinaloa",
        title: "Aguachile Verde de Camarón de Sinaloa",
        category: "mariscos",
        categoryLabel: "Costas y Mar del Pacífico",
        region: "Mazatlán / Culiacán, Sinaloa",
        origin: "Mazatlán / Culiacán, Sinaloa",
        portion: "Plato de 220g con tostadas raspadas al comal",
        preparationTime: "15 min",
        priceMXN: 385.00,
        badge: "Pesca Sustentable",
        cornType: "Tostadas Raspadas de Maíz Criollo",
        spiceLevel: 3,
        spicyLevel: "Auténtico Chiltepín Picante",
        image: "images/aguachile_verde_camaron.jpg",
        rating: 99,
        description: "Camarones azules del Mar de Cortés mariposeados al momento y curtidos en jugo de limón verde colima con marinada emulsionada de chile chiltepín sonorense, chile serrano, cilantro y sal de mar. Montado con pepino persa y cebolla morada en pluma.",
        ingredients: ["Camarón azul fresco de Mazatlán", "Chile chiltepín y serrano verde", "Jugo fresco de limón agrio", "Pepino persa en rodajas finas", "Tostadas raspadas de maíz criollo"],
        pairingSuggestion: "Cerveza Clara del Pacífico con limón o Vino Blanco Sauvignon Blanc",
        pairingRecommendation: "Cerveza Clara del Pacífico con limón o Vino Blanco Sauvignon Blanc",
        chefNote: "Se cura únicamente 4 minutos para mantener la textura carnosa y dulce del camarón.",
        customOptions: {
            cornVarieties: ["Tostadas Raspadas de Maíz Amarillo", "Totopos de Maíz Azul"],
            salsas: ["Chiltepín Tradicional Bravo (3 Chiles)", "Chiltepín Nivel Medio (1 Chile)", "Aguachile Negro con Ceniza de Habanero"],
            doneness: ["Curado al Punto Fresco (4 min)", "Curado Firme al Limón (8 min)"]
        }
    },
    {
        id: "10",
        name: "Ceviche de Huachinango estilo Acapulco",
        title: "Ceviche de Huachinango estilo Acapulco",
        category: "mariscos",
        categoryLabel: "Costas y Mar del Pacífico",
        region: "Guerrero / Costa Chica",
        origin: "Guerrero / Costa Chica",
        portion: "Copa coctelera de cristal de 240g con galletas y tostadas",
        preparationTime: "15 min",
        priceMXN: 420.00,
        badge: "Pesca de Línea",
        cornType: "Tostadas Horneadas de Maíz Amarillo",
        spiceLevel: 2,
        spicyLevel: "Salsa Bruja y Chile Cuaresmeño",
        image: "images/ceviche_huachinango.jpg",
        rating: 96,
        description: "Lomo de huachinango salvaje cortado en cubos firmes, macerado en jugo de lima y bañado con salsa coctelera tradicional de jitomate guaje, jugo de almeja, cilantro, aguacate tierno, aceite de oliva virgen y toques de salsa bruja de hierbas.",
        ingredients: ["Huachinango del Golfo de México", "Salsa tradicional de jitomate y almeja", "Aguacate criollo en cubos", "Aceitunas manzanilla y alcaparras", "Galletas saladas y tostadas de maíz"],
        pairingSuggestion: "Clamato preparado con cerveza artesanal o Vino Rosado seco",
        pairingRecommendation: "Clamato preparado con cerveza artesanal o Vino Rosado seco",
        chefNote: "Un tributo a la época dorada de la bahía de Acapulco.",
        customOptions: {
            cornVarieties: ["Tostadas Horneadas de Maíz Amarillo", "Galletas Saladas Clásicas"],
            salsas: ["Salsa Coctelera Tradicional con Toque de Salsa Bruja", "Salsa Coctelera Suave sin Picante"],
            doneness: ["Cubos de Huachinango Fresco al Momento"]
        }
    },
    {
        id: "11",
        name: "Pozole Verde de Guerrero con Pollo de Pastoreo",
        title: "Pozole Verde de Guerrero con Pollo de Pastoreo",
        category: "caldos",
        categoryLabel: "Caldos & Ollas Tradicionales",
        region: "Chilpancingo / Tixtla, Guerrero",
        origin: "Chilpancingo / Tixtla, Guerrero",
        portion: "Tazón hondo de barro de 450ml con guarnición completa",
        preparationTime: "20 min",
        priceMXN: 295.00,
        badge: "Jueves Pozolero",
        cornType: "Maíz Cacahuazintle de Grano Grande",
        spiceLevel: 2,
        spicyLevel: "Serrano y Pepita de Calabaza",
        image: "images/pozole_verde_guerrero.jpg",
        rating: 97,
        description: "Maíz cacahuazintle reventado en flor en caldo denso elaborado con mole verde de pepitas de calabaza tostadas, tomate verde milpero, chile poblano, epazote y hojas de rábano. Servido con carne deshebrada de pollo de libre pastoreo.",
        ingredients: ["Maíz cacahuazintle de grano grande", "Pollo orgánico de libre pastoreo", "Pasta de pipián verde y epazote", "Guarnición de orégano, chile piquín, cebolla y rábano", "Tacos dorados de papa con queso"],
        pairingSuggestion: "Mezcal Verde de Guerrero o Cerveza Ámbar",
        pairingRecommendation: "Mezcal Verde de Guerrero o Cerveza Ámbar",
        chefNote: "Se acompaña tradicionalmente de chicharrón crujiente de cerdo y aguacate.",
        customOptions: {
            cornVarieties: ["Grano Cacahuazintle Reventado en Flor Tradicional"],
            salsas: ["Pipián Verde de Pepitas (Medio)", "Chile Piquín Seco en Molinillo"],
            doneness: ["Pollo de Pastoreo Deshebrado", "Surtida: Pollo y Cabeza de Cerdo Tradicional"]
        }
    },
    {
        id: "12",
        name: "Churros de Rueda con Chocolate de Metate",
        title: "Churros de Rueda con Chocolate de Metate",
        category: "postres",
        categoryLabel: "Repostería & Dulcería Mexicana",
        region: "Coyoacán / Michoacán",
        origin: "Coyoacán / Michoacán",
        portion: "Orden de 5 churros con jícara de chocolate y dip de cajeta",
        preparationTime: "15 min",
        priceMXN: 195.00,
        badge: "Fritura al Momento",
        cornType: "Masa Artesanal y Canela de Ceilán",
        spiceLevel: 0,
        spicyLevel: "Toque de Canela de Ceilán",
        image: "images/churros_chocolate_metate.jpg",
        rating: 98,
        description: "Churros crujientes elaborados al minuto con masa tradicional de trigo y vainilla, espolvoreados con azúcar mascabado y canela molida. Servidos con una jícara de chocolate espeso espumado con molinillo de madera y cajeta quemada de leche de cabra de Celaya.",
        ingredients: ["Churros recién fritos en aceite vegetal puro", "Azúcar de caña y canela aromática", "Chocolate caliente de metate oaxaqueño", "Cajeta de Celaya elaborada en cazo de cobre", "Rompope tradicional de convento"],
        pairingSuggestion: "Café de olla endulzado con piloncillo y clavo de olor",
        pairingRecommendation: "Café de olla endulzado con piloncillo y clavo de olor",
        chefNote: "Servidos en atado de papel estraza con cucharas de madera torneada.",
        customOptions: {
            cornVarieties: ["Churros Tradicionales con Canela y Azúcar Mascabado"],
            salsas: ["Chocolate de Metate de Oaxaca y Cajeta de Celaya", "Rompope Artesanal de Vainilla Papantla"],
            doneness: ["Fritura Dorada y Crujiente al Momento"]
        }
    }
]);

// Alias para garantizar compatibilidad con módulos del portal.
// Remediación VULN-16: const + deepFreeze, no se puede reasignar ni modificar el catálogo.
const MESTIZA_MENU = DISHES_CATALOG;
