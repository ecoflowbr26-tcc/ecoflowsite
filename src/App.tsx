import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { 
  Search, 
  ShoppingBag, 
  User as UserIcon, 
  Leaf, 
  Menu, 
  X, 
  Plus, 
  Trash2, 
  ChevronRight,
  ArrowRight,
  Recycle,
  Package,
  History,
  LogOut,
  Camera,
  Globe,
  Upload,
  AlertCircle,
  Image as ImageIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Product, User, CartItem, UserProfile } from './types';
import { api } from './api';

// --- Components ---

const Navbar = ({ 
  user, 
  cartCount, 
  onOpenCart, 
  onOpenAuth, 
  onGoHome, 
  onGoProfile 
}: { 
  user: User | null, 
  cartCount: number, 
  onOpenCart: () => void, 
  onOpenAuth: () => void,
  onGoHome: () => void,
  onGoProfile: () => void
}) => {
  const { t, i18n } = useTranslation();
  
  const toggleLanguage = () => {
    const langs = ['en', 'pt', 'es'];
    const currentIdx = langs.indexOf(i18n.language.split('-')[0]);
    const nextIdx = (currentIdx + 1) % langs.length;
    i18n.changeLanguage(langs[nextIdx]);
  };

  const getLangLabel = () => {
    const lang = i18n.language.split('-')[0];
    if (lang === 'en') return 'EN';
    if (lang === 'pt') return 'PT';
    if (lang === 'es') return 'ES';
    return 'PT';
  };

  return (
    <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-black/5 px-4 py-3">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <div 
          className="flex items-center gap-2 cursor-pointer group"
          onClick={onGoHome}
        >
          <div className="bg-primary p-1.5 rounded-lg group-hover:rotate-12 transition-transform">
            <Leaf className="text-white w-5 h-5" />
          </div>
          <span className="font-bold text-xl tracking-tighter text-primary">ECOFLOW</span>
        </div>

        <div className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-600">
          <button onClick={onGoHome} className="hover:text-primary transition-colors">{t('marketplace')}</button>
          <button className="hover:text-primary transition-colors">{t('sustainability')}</button>
          <button className="hover:text-primary transition-colors">{t('community')}</button>
        </div>

        <div className="flex items-center gap-4">
          <button 
            onClick={toggleLanguage}
            className="flex items-center gap-1.5 p-2 hover:bg-black/5 rounded-full transition-colors text-gray-600"
            title="Switch Language"
          >
            <Globe className="w-5 h-5" />
            <span className="text-xs font-bold uppercase">{getLangLabel()}</span>
          </button>

          <button 
            onClick={onOpenCart}
            className="relative p-2 hover:bg-black/5 rounded-full transition-colors"
          >
            <ShoppingBag className="w-5 h-5 text-gray-700" />
            {cartCount > 0 && (
              <span className="absolute top-0 right-0 bg-primary text-white text-[10px] font-bold w-4 h-4 flex items-center justify-center rounded-full">
                {cartCount}
              </span>
            )}
          </button>
          
          {user ? (
            <button 
              onClick={onGoProfile}
              className="flex items-center gap-2 p-1 pr-3 hover:bg-black/5 rounded-full transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center overflow-hidden">
                {user.photo_url ? <img src={user.photo_url} className="w-full h-full object-cover" /> : <UserIcon className="w-4 h-4 text-secondary" />}
              </div>
              <span className="text-sm font-medium text-gray-700 hidden sm:block">{user.name}</span>
            </button>
          ) : (
            <button 
              onClick={onOpenAuth}
              className="bg-primary text-white px-5 py-2 rounded-full text-sm font-semibold hover:opacity-90 transition-opacity"
            >
              {t('login')}
            </button>
          )}
        </div>
      </div>
    </nav>
  );
};

const ProductCard = ({ product, onClick }: any) => {
  const { t } = useTranslation();
  let imageUrl = product.image_url;
  try {
    const urls = JSON.parse(product.image_url);
    if (Array.isArray(urls) && urls.length > 0) {
      imageUrl = urls[0];
    }
  } catch (e) {
    // Fallback if not JSON
  }

  return (
    <motion.div 
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      className="bg-white rounded-2xl overflow-hidden border border-black/5 shadow-sm group cursor-pointer"
      onClick={onClick}
    >
      <div className="aspect-[4/3] overflow-hidden relative">
        <img 
          src={imageUrl} 
          alt={product.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          referrerPolicy="no-referrer"
        />
        <div className="absolute top-3 left-3">
          <span className="bg-white/90 backdrop-blur px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider text-secondary">
            {product.category}
          </span>
        </div>
      </div>
      <div className="p-4">
        <div className="flex justify-between items-start mb-1">
          <h3 className="font-semibold text-gray-900 group-hover:text-primary transition-colors">{product.title}</h3>
          <span className="font-bold text-primary">${product.price.toFixed(2)}</span>
        </div>
        <p className="text-xs text-gray-500 line-clamp-2 mb-3">{product.description}</p>
        <div className="flex items-center gap-2 text-[10px] font-medium text-secondary bg-accent/30 px-2 py-1 rounded-md w-fit">
          <Recycle className="w-3 h-3" />
          {product.material}
        </div>
      </div>
    </motion.div>
  );
};

const AuthModal = ({ isOpen, onClose, onAuthSuccess }: { isOpen: boolean, onClose: () => void, onAuthSuccess: (user: User) => void }) => {
  const { t } = useTranslation();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = isLogin 
        ? await api.auth.login({ email, password })
        : await api.auth.register({ email, password, name });
      
      if (res.error) throw new Error(res.error);
      onAuthSuccess(res);
      onClose();
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white w-full max-w-md rounded-3xl p-8 shadow-2xl relative"
      >
        <button onClick={onClose} className="absolute top-6 right-6 p-2 hover:bg-black/5 rounded-full">
          <X className="w-5 h-5" />
        </button>
        
        <div className="text-center mb-8">
          <div className="bg-primary/10 w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Leaf className="text-primary w-6 h-6" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900">{isLogin ? t('welcome_back') : t('join_ecoflow')}</h2>
          <p className="text-gray-500 text-sm">Empowering circular economy through crafts.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5 ml-1">{t('full_name')}</label>
              <input 
                type="text" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                placeholder="John Doe"
                required
              />
            </div>
          )}
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5 ml-1">{t('email')}</label>
            <input 
              type="email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
              placeholder="name@example.com"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5 ml-1">{t('password')}</label>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
              placeholder="••••••••"
              required
            />
          </div>

          {error && <p className="text-red-500 text-xs font-medium text-center">{error}</p>}

          <button className="w-full bg-primary text-white py-4 rounded-xl font-bold hover:opacity-90 transition-opacity shadow-lg shadow-primary/20">
            {isLogin ? t('sign_in') : t('create_account')}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-gray-100 text-center">
          <p className="text-sm text-gray-500">
            {isLogin ? t('dont_have_account') : t('already_have_account')}{' '}
            <button 
              onClick={() => setIsLogin(!isLogin)}
              className="text-primary font-bold hover:underline"
            >
              {isLogin ? t('signup') : t('login')}
            </button>
          </p>
        </div>
      </motion.div>
    </div>
  );
};

const CartDrawer = ({ 
  isOpen, 
  onClose, 
  items, 
  onUpdateQty, 
  onRemove, 
  onCheckout 
}: { 
  isOpen: boolean, 
  onClose: () => void, 
  items: CartItem[],
  onUpdateQty: (id: number, delta: number) => void,
  onRemove: (id: number) => void,
  onCheckout: () => void
}) => {
  const { t } = useTranslation();
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[110]"
          />
          <motion.div 
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 h-full w-full max-w-md bg-white z-[120] shadow-2xl flex flex-col"
          >
            <div className="p-6 border-b flex items-center justify-between">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-primary" />
                {t('your_cart')}
              </h2>
              <button onClick={onClose} className="p-2 hover:bg-black/5 rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center opacity-50">
                  <ShoppingBag className="w-12 h-12 mb-4" />
                  <p className="font-medium">{t('cart_empty')}</p>
                  <button onClick={onClose} className="text-primary text-sm font-bold mt-2">{t('start_shopping')}</button>
                </div>
              ) : (
                items.map(item => {
                  let imageUrl = item.image_url;
                  try {
                    const urls = JSON.parse(item.image_url);
                    if (Array.isArray(urls) && urls.length > 0) imageUrl = urls[0];
                  } catch (e) {}

                  return (
                    <div key={item.id} className="flex gap-4">
                      <div className="w-20 h-20 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0">
                        <img src={imageUrl} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-gray-900 truncate">{item.title}</h4>
                        <p className="text-xs text-gray-500 mb-2">{item.material}</p>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3 bg-gray-100 rounded-lg px-2 py-1">
                            <button onClick={() => onUpdateQty(item.id, -1)} className="hover:text-primary"><X className="w-3 h-3 rotate-45" /></button>
                            <span className="text-xs font-bold w-4 text-center">{item.quantity}</span>
                            <button onClick={() => onUpdateQty(item.id, 1)} className="hover:text-primary"><Plus className="w-3 h-3" /></button>
                          </div>
                          <span className="font-bold text-primary">${(item.price * item.quantity).toFixed(2)}</span>
                        </div>
                      </div>
                      <button onClick={() => onRemove(item.id)} className="text-gray-300 hover:text-red-500 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            {items.length > 0 && (
              <div className="p-6 border-t bg-gray-50">
                <div className="flex justify-between items-center mb-6">
                  <span className="text-gray-500 font-medium">{t('total_amount')}</span>
                  <span className="text-2xl font-bold text-primary">${total.toFixed(2)}</span>
                </div>
                <button 
                  onClick={onCheckout}
                  className="w-full bg-primary text-white py-4 rounded-2xl font-bold hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                >
                  {t('checkout_now')}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

// --- Legal Pages ---

const PrivacyPolicy = ({ onBack }: { onBack: () => void }) => {
  const { t } = useTranslation();
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <button onClick={onBack} className="flex items-center gap-2 text-gray-500 hover:text-primary font-bold mb-8 transition-colors">
        <ArrowRight className="w-4 h-4 rotate-180" />
        {t('back_to_home')}
      </button>
      <h1 className="text-4xl font-bold text-gray-900 mb-8">{t('privacy_policy')}</h1>
      <div className="max-w-none space-y-8 text-gray-600">
        <section>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">1. Coleta de Dados</h2>
          <p className="leading-relaxed">Coletamos informações que você nos fornece diretamente, como nome, endereço de e-mail e detalhes de entrega ao realizar uma compra ou criar uma conta.</p>
        </section>
        <section>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">2. Uso de Cookies</h2>
          <p className="leading-relaxed">Utilizamos cookies para melhorar sua experiência de navegação, lembrar suas preferências e analisar o tráfego do site. Você pode gerenciar suas preferências de cookies nas configurações do seu navegador.</p>
        </section>
        <section>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">3. Armazenamento de Dados</h2>
          <p className="leading-relaxed">Seus dados são armazenados de forma segura e protegida contra acesso não autorizado. Mantemos seus dados apenas pelo tempo necessário para cumprir as finalidades descritas nesta política.</p>
        </section>
        <section>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">4. Seus Direitos</h2>
          <p className="leading-relaxed">Você tem o direito de acessar, corrigir ou excluir seus dados pessoais a qualquer momento. Para exercer esses direitos, entre em contato conosco.</p>
        </section>
        <section>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">5. Contato</h2>
          <p className="leading-relaxed">Se tiver dúvidas sobre esta política, entre em contato pelo e-mail: <span className="text-primary font-medium">support@ecoflow.com</span></p>
        </section>
      </div>
    </div>
  );
};

const CookiesPolicy = ({ onBack }: { onBack: () => void }) => {
  const { t } = useTranslation();
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <button onClick={onBack} className="flex items-center gap-2 text-gray-500 hover:text-primary font-bold mb-8 transition-colors">
        <ArrowRight className="w-4 h-4 rotate-180" />
        {t('back_to_home')}
      </button>
      <h1 className="text-4xl font-bold text-gray-900 mb-8">{t('cookies_policy')}</h1>
      <div className="max-w-none space-y-8 text-gray-600">
        <section>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">O que são Cookies?</h2>
          <p className="leading-relaxed">Cookies são pequenos arquivos de texto enviados pelo site ao seu navegador e armazenados no seu dispositivo. Eles permitem que o site lembre informações sobre sua visita.</p>
        </section>
        <section>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Quais Cookies usamos?</h2>
          <ul className="list-disc pl-5 space-y-3">
            <li><strong>Cookies Essenciais:</strong> Necessários para o funcionamento básico do site.</li>
            <li><strong>Cookies de Preferência:</strong> Lembram suas escolhas, como idioma e região.</li>
            <li><strong>Cookies Analíticos:</strong> Ajudam-nos a entender como os usuários interagem com o site.</li>
          </ul>
        </section>
        <section>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Como desativar?</h2>
          <p className="leading-relaxed">Você pode configurar seu navegador para recusar todos ou alguns cookies, ou para alertá-lo quando sites configurarem ou acessarem cookies. Se você desativar ou recusar cookies, observe que algumas partes deste site podem ficar inacessíveis ou não funcionar corretamente.</p>
        </section>
      </div>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const { t } = useTranslation();
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<'home' | 'product' | 'profile' | 'create' | 'privacy' | 'cookies'>('home');
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [category, setCategory] = useState<string>('');
  const [search, setSearch] = useState('');
  const [profileData, setProfileData] = useState<UserProfile | null>(null);
  
  // Create Listing State
  const [createFiles, setCreateFiles] = useState<File[]>([]);
  const [createPreviews, setCreatePreviews] = useState<string[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initialView = params.get('view');
    if (initialView && ['home', 'product', 'profile', 'create', 'privacy', 'cookies'].includes(initialView)) {
      setView(initialView as any);
    }
    fetchProducts();
  }, [category]);

  const fetchProducts = async () => {
    const data = await api.products.list(category || undefined, search || undefined);
    setProducts(data);
  };

  const handleAddToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { ...product, quantity: 1 }];
    });
    setIsCartOpen(true);
  };

  const handleUpdateCartQty = (id: number, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.id === id) {
        const newQty = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  const handleRemoveFromCart = (id: number) => {
    setCart(prev => prev.filter(item => item.id !== id));
  };

  const handleCheckout = async () => {
    if (!user) {
      setIsAuthOpen(true);
      return;
    }
    const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    await api.orders.create({
      buyer_id: user.id,
      items: cart,
      total_price: total
    });
    setCart([]);
    setIsCartOpen(false);
    alert(t('order_placed'));
    goToProfile();
  };

  const goToProfile = async () => {
    if (!user) {
      setIsAuthOpen(true);
      return;
    }
    const data = await api.users.getProfile(user.id);
    setProfileData(data);
    setView('profile');
  };

  const handleCreateProduct = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;
    const formData = new FormData(e.currentTarget);
    const data = {
      seller_id: user.id,
      title: formData.get('title'),
      description: formData.get('description'),
      material: formData.get('material'),
      price: parseFloat(formData.get('price') as string),
      category: formData.get('category'),
      image_url: `https://picsum.photos/seed/${Math.random()}/400/300`,
      impact_info: formData.get('impact_info')
    };
    await api.products.create(data);
    fetchProducts();
    setView('home');
  };

  return (
    <div className="min-h-screen flex flex-col font-sans">
      <Navbar 
        user={user} 
        cartCount={cart.reduce((s, i) => s + i.quantity, 0)}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenAuth={() => setIsAuthOpen(true)}
        onGoHome={() => setView('home')}
        onGoProfile={goToProfile}
      />

      <main className="flex-1">
        {view === 'home' && (
          <div className="max-w-7xl mx-auto px-4 py-8">
            {/* Hero Banner */}
            <div className="relative rounded-3xl overflow-hidden mb-12 bg-primary h-[400px] flex items-center">
              <img 
                src="https://picsum.photos/seed/nature/1200/600" 
                className="absolute inset-0 w-full h-full object-cover opacity-40 mix-blend-overlay"
                referrerPolicy="no-referrer"
              />
              <div className="relative z-10 px-8 md:px-16 max-w-2xl">
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                >
                  <span className="bg-white/20 backdrop-blur text-white text-xs font-bold px-3 py-1 rounded-full mb-4 inline-block tracking-widest uppercase">
                    {t('sustainable_marketplace')}
                  </span>
                  <h1 className="text-5xl md:text-6xl font-bold text-white mb-6 leading-tight tracking-tighter">
                    {t('hero_title_1')} <span className="text-accent">{t('hero_title_2')}</span>
                  </h1>
                  <p className="text-white/80 text-lg mb-8 max-w-lg">
                    {t('hero_subtitle')}
                  </p>
                  <div className="flex gap-4">
                    <button 
                      onClick={() => setView('home')}
                      className="bg-white text-primary px-8 py-4 rounded-2xl font-bold hover:bg-accent transition-colors flex items-center gap-2"
                    >
                      {t('shop_now')}
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => user ? setView('create') : setIsAuthOpen(true)}
                      className="bg-white/10 backdrop-blur text-white border border-white/20 px-8 py-4 rounded-2xl font-bold hover:bg-white/20 transition-colors"
                    >
                      {t('start_selling')}
                    </button>
                  </div>
                </motion.div>
              </div>
            </div>

            {/* Search & Filters */}
            <div className="flex flex-col md:flex-row gap-4 mb-12 items-center justify-between">
              <div className="relative w-full md:max-w-md">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input 
                  type="text"
                  placeholder={t('search_placeholder')}
                  className="w-full pl-12 pr-4 py-4 rounded-2xl border border-black/5 bg-white shadow-sm focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && fetchProducts()}
                />
              </div>
              <div className="flex gap-2 overflow-x-auto w-full md:w-auto pb-2 md:pb-0">
                {['', 'Decoration', 'Utensils', 'Toys', 'Art'].map(cat => (
                  <button
                    key={cat}
                    onClick={() => setCategory(cat)}
                    className={`px-6 py-3 rounded-xl text-sm font-bold whitespace-nowrap transition-all ${
                      category === cat 
                        ? 'bg-primary text-white shadow-lg shadow-primary/20' 
                        : 'bg-white text-gray-500 border border-black/5 hover:bg-gray-50'
                    }`}
                  >
                    {cat || t('all_items')}
                  </button>
                ))}
              </div>
            </div>

            {/* Product Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {products.map(product => (
                <ProductCard 
                  key={product.id} 
                  product={product} 
                  onClick={() => {
                    setSelectedProductId(product.id);
                    setView('product');
                  }}
                />
              ))}
            </div>
          </div>
        )}

        {view === 'product' && selectedProductId && (
          <ProductDetail 
            id={selectedProductId} 
            onBack={() => setView('home')} 
            onAddToCart={handleAddToCart}
          />
        )}

        {view === 'profile' && profileData && (
          <div className="max-w-5xl mx-auto px-4 py-12">
            <div className="flex flex-col md:flex-row gap-12 items-start">
              <div className="w-full md:w-1/3 bg-white p-8 rounded-3xl border border-black/5 shadow-sm">
                <div className="text-center mb-8">
                  <div className="w-32 h-32 rounded-3xl bg-accent mx-auto mb-4 flex items-center justify-center overflow-hidden relative group">
                    {profileData.photo_url ? <img src={profileData.photo_url} className="w-full h-full object-cover" /> : <UserIcon className="w-12 h-12 text-secondary" />}
                    <label className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer">
                      <Camera className="text-white w-8 h-8" />
                      <input type="file" className="hidden" accept="image/*" onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          try {
                            const res = await api.upload([file]);
                            if (res.error) throw new Error(res.error);
                            if (res.urls && res.urls.length > 0) {
                              await api.users.update(user!.id, { photo_url: res.urls[0] });
                              goToProfile();
                            }
                          } catch (err: any) {
                            alert(err.message || "Failed to upload profile photo");
                          }
                        }
                      }} />
                    </label>
                  </div>
                  <h2 className="text-2xl font-bold text-gray-900">{profileData.name}</h2>
                  <p className="text-sm text-gray-500">{profileData.email}</p>
                </div>
                <div className="space-y-6">
                  <div>
                    <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">{t('about')}</h3>
                    <p className="text-sm text-gray-600 leading-relaxed">{profileData.bio || t('no_bio')}</p>
                  </div>
                  <div className="pt-6 border-t flex flex-col gap-2">
                    <button 
                      onClick={() => setView('create')}
                      className="w-full bg-primary text-white py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2"
                    >
                      <Plus className="w-4 h-4" />
                      {t('create_new_listing')}
                    </button>
                    <button 
                      onClick={() => { setUser(null); setView('home'); }}
                      className="w-full bg-red-50 text-red-600 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2"
                    >
                      <LogOut className="w-4 h-4" />
                      {t('sign_out')}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex-1 space-y-12">
                <section>
                  <div className="flex items-center gap-2 mb-6">
                    <Package className="text-primary w-5 h-5" />
                    <h3 className="text-xl font-bold">{t('my_listings')}</h3>
                  </div>
                  {profileData.products.length === 0 ? (
                    <div className="bg-gray-50 rounded-2xl p-12 text-center border-2 border-dashed border-gray-200">
                      <p className="text-gray-400 font-medium">{t('no_listings')}</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {profileData.products.map(p => {
                        let imageUrl = p.image_url;
                        try {
                          const urls = JSON.parse(p.image_url);
                          if (Array.isArray(urls) && urls.length > 0) imageUrl = urls[0];
                        } catch (e) {}

                        return (
                          <div key={p.id} className="flex gap-4 bg-white p-3 rounded-2xl border border-black/5">
                            <img src={imageUrl} className="w-20 h-20 rounded-xl object-cover" referrerPolicy="no-referrer" />
                            <div>
                              <h4 className="font-bold text-sm">{p.title}</h4>
                              <p className="text-xs text-gray-500 mb-2">${p.price.toFixed(2)}</p>
                              <span className="text-[10px] bg-accent px-2 py-0.5 rounded-full font-bold text-secondary">{p.category}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                <section>
                  <div className="flex items-center gap-2 mb-6">
                    <History className="text-primary w-5 h-5" />
                    <h3 className="text-xl font-bold">{t('purchase_history')}</h3>
                  </div>
                  <div className="space-y-4">
                    {profileData.purchases.map(order => (
                      <div key={order.id} className="bg-white p-6 rounded-2xl border border-black/5 flex justify-between items-center">
                        <div>
                          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">{t('order')} #{order.id}</p>
                          <h4 className="font-bold text-gray-900">{order.product_titles}</h4>
                          <p className="text-xs text-gray-500">{new Date(order.created_at).toLocaleDateString()}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-primary">${order.total_price.toFixed(2)}</p>
                          <span className="text-[10px] font-bold uppercase tracking-widest text-green-600 bg-green-50 px-2 py-1 rounded-md">{order.status}</span>
                        </div>
                      </div>
                    ))}
                    {profileData.purchases.length === 0 && (
                      <p className="text-gray-400 text-sm italic">{t('no_purchases')}</p>
                    )}
                  </div>
                </section>
              </div>
            </div>
          </div>
        )}

        {view === 'create' && (
          <div className="max-w-2xl mx-auto px-4 py-12">
            <div className="bg-white p-8 rounded-3xl border border-black/5 shadow-sm">
              <h2 className="text-2xl font-bold mb-8 flex items-center gap-2">
                <Plus className="text-primary w-6 h-6" />
                {t('create_new_listing')}
              </h2>
              
              {createError && (
                <div className="mb-6 p-4 bg-red-50 border border-red-100 text-red-600 rounded-xl text-sm font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  {createError}
                </div>
              )}

              <form onSubmit={async (e) => {
                e.preventDefault();
                if (!user) return;
                setIsCreating(true);
                setCreateError(null);

                try {
                  const formData = new FormData(e.currentTarget);
                  
                  let imageUrls: string[] = [];
                  if (createFiles.length > 0) {
                    const res = await api.upload(createFiles);
                    if (res.error) throw new Error(res.error);
                    imageUrls = res.urls || [];
                  } else {
                    imageUrls = [`https://picsum.photos/seed/${Math.random()}/400/300`];
                  }

                  const data = {
                    seller_id: user.id,
                    title: formData.get('title'),
                    description: formData.get('description'),
                    material: formData.get('material'),
                    price: parseFloat(formData.get('price') as string),
                    category: formData.get('category'),
                    image_urls: imageUrls,
                    impact_info: formData.get('impact_info')
                  };
                  await api.products.create(data);
                  
                  // Reset state
                  setCreateFiles([]);
                  setCreatePreviews([]);
                  fetchProducts();
                  setView('home');
                } catch (err: any) {
                  setCreateError(err.message || "Failed to create listing. Please try again.");
                } finally {
                  setIsCreating(false);
                }
              }} className="space-y-6">
                <div className="grid grid-cols-2 gap-6">
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">{t('product_title')}</label>
                    <input name="title" required className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none focus:border-primary" placeholder="e.g. Recycled Glass Vase" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">{t('price')} ($)</label>
                    <input name="price" type="number" step="0.01" required className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none focus:border-primary" placeholder="0.00" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">{t('category')}</label>
                    <select name="category" className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none focus:border-primary bg-white">
                      <option>Decoration</option>
                      <option>Utensils</option>
                      <option>Toys</option>
                      <option>Art</option>
                    </select>
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">{t('recycled_material')}</label>
                    <input name="material" required className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none focus:border-primary" placeholder="e.g. PET Bottles, Cardboard" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">{t('description')}</label>
                    <textarea name="description" rows={4} required className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none focus:border-primary resize-none" placeholder="Tell the story of your craft..."></textarea>
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">{t('environmental_impact_info')}</label>
                    <input name="impact_info" required className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none focus:border-primary" placeholder="e.g. Made from 5 recycled PET bottles" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">{t('product_images')} (Max 5)</label>
                    
                    {createPreviews.length > 0 && (
                      <div className="grid grid-cols-5 gap-2 mb-4">
                        {createPreviews.map((url, idx) => (
                          <div key={idx} className="relative aspect-square rounded-lg overflow-hidden border border-black/5 group">
                            <img src={url} className="w-full h-full object-cover" />
                            <button 
                              type="button"
                              onClick={() => {
                                setCreateFiles(prev => prev.filter((_, i) => i !== idx));
                                setCreatePreviews(prev => prev.filter((_, i) => i !== idx));
                              }}
                              className="absolute top-1 right-1 bg-white/80 backdrop-blur-sm p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <X className="w-3 h-3 text-red-500" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="border-2 border-dashed border-gray-200 rounded-2xl p-8 text-center hover:border-primary transition-colors relative group">
                      <input 
                        type="file" 
                        multiple 
                        accept="image/*" 
                        name="images"
                        onChange={(e) => {
                          const files = Array.from(e.target.files || []) as File[];
                          if (files.length + createFiles.length > 5) {
                            setCreateError("Maximum 5 images allowed");
                            return;
                          }
                          
                          // Validate file sizes
                          const oversized = files.filter(f => f.size > 5 * 1024 * 1024);
                          if (oversized.length > 0) {
                            setCreateError("Some files are too large (Max 5MB)");
                            return;
                          }

                          setCreateFiles(prev => [...prev, ...files]);
                          const newPreviews = files.map(file => URL.createObjectURL(file));
                          setCreatePreviews(prev => [...prev, ...newPreviews]);
                        }}
                        className="absolute inset-0 opacity-0 cursor-pointer z-10" 
                      />
                      <div className="flex flex-col items-center pointer-events-none">
                        <Upload className="w-10 h-10 text-gray-300 mb-2 group-hover:text-primary transition-colors" />
                        <p className="text-sm text-gray-500 font-medium">{t('drag_drop_images')}</p>
                        <p className="text-xs text-gray-400 mt-1">JPG, PNG, WEBP (Max 5MB)</p>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex gap-4 pt-4">
                  <button 
                    type="button" 
                    onClick={() => {
                      setCreateFiles([]);
                      setCreatePreviews([]);
                      setView('home');
                    }} 
                    className="flex-1 py-4 rounded-xl font-bold text-gray-400 hover:bg-gray-50 transition-colors"
                  >
                    {t('cancel')}
                  </button>
                  <button 
                    type="submit" 
                    disabled={isCreating}
                    className="flex-[2] bg-primary text-white py-4 rounded-xl font-bold hover:opacity-90 transition-opacity shadow-lg shadow-primary/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {isCreating ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        {t('publishing')}...
                      </>
                    ) : (
                      t('publish_listing')
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
        {view === 'privacy' && (
          <PrivacyPolicy onBack={() => setView('home')} />
        )}

        {view === 'cookies' && (
          <CookiesPolicy onBack={() => setView('home')} />
        )}
      </main>

      <footer className="bg-white border-t border-black/5 py-12 px-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-2">
            <div className="bg-primary p-1 rounded-lg">
              <Leaf className="text-white w-4 h-4" />
            </div>
            <span className="font-bold text-lg tracking-tighter text-primary">ECOFLOW</span>
          </div>
          <div className="flex gap-8 text-sm font-medium text-gray-400">
            <button onClick={() => setView('privacy')} className="hover:text-primary transition-colors">{t('privacy_policy')}</button>
            <button onClick={() => setView('cookies')} className="hover:text-primary transition-colors">{t('cookies_policy')}</button>
            <a href="#" className="hover:text-primary transition-colors">Contact Us</a>
          </div>
          <p className="text-xs text-gray-400">© 2026 ECOFLOW. All rights reserved.</p>
        </div>
      </footer>

      <AuthModal 
        isOpen={isAuthOpen} 
        onClose={() => setIsAuthOpen(false)} 
        onAuthSuccess={(u) => { setUser(u); setIsAuthOpen(false); }} 
      />
      
      <CartDrawer 
        isOpen={isCartOpen} 
        onClose={() => setIsCartOpen(false)} 
        items={cart}
        onUpdateQty={handleUpdateCartQty}
        onRemove={handleRemoveFromCart}
        onCheckout={handleCheckout}
      />
    </div>
  );
}

function ProductDetail({ id, onBack, onAddToCart }: { id: number, onBack: () => void, onAddToCart: (p: Product) => void }) {
  const { t } = useTranslation();
  const [product, setProduct] = useState<Product | null>(null);
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => {
    api.products.get(id.toString()).then(setProduct);
  }, [id]);

  if (!product) return null;

  let images: string[] = [];
  try {
    images = JSON.parse(product.image_url);
    if (!Array.isArray(images)) images = [product.image_url];
  } catch (e) {
    images = [product.image_url];
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <button onClick={onBack} className="flex items-center gap-2 text-gray-500 hover:text-primary font-bold mb-8 transition-colors">
        <ArrowRight className="w-4 h-4 rotate-180" />
        {t('back_to_marketplace')}
      </button>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
        <div className="space-y-4">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="rounded-3xl overflow-hidden bg-white border border-black/5 aspect-square"
          >
            <AnimatePresence mode="wait">
              <motion.img 
                key={activeImage}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                src={images[activeImage]} 
                className="w-full h-full object-cover" 
                referrerPolicy="no-referrer" 
              />
            </AnimatePresence>
          </motion.div>
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-2">
              {images.map((img, idx) => (
                <button 
                  key={idx}
                  onClick={() => setActiveImage(idx)}
                  className={`w-20 h-20 rounded-xl overflow-hidden border-2 transition-all flex-shrink-0 ${activeImage === idx ? 'border-primary' : 'border-transparent opacity-60'}`}
                >
                  <img src={img} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                </button>
              ))}
            </div>
          )}
        </div>

        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex flex-col"
        >
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-4">
              <span className="bg-accent text-secondary text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wider">{product.category}</span>
              <span className="bg-primary/10 text-primary text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wider flex items-center gap-1">
                <Recycle className="w-3 h-3" />
                {product.material}
              </span>
            </div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">{product.title}</h1>
            <p className="text-3xl font-bold text-primary mb-6">${product.price.toFixed(2)}</p>
            <p className="text-gray-600 leading-relaxed mb-8">{product.description}</p>
            
            <div className="bg-accent/30 p-4 rounded-2xl border border-accent/50 mb-8">
              <div className="flex items-center gap-3">
                <div className="bg-white p-2 rounded-xl">
                  <Leaf className="text-primary w-5 h-5" />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-secondary uppercase tracking-widest">{t('environmental_impact')}</p>
                  <p className="text-sm font-bold text-gray-800">{product.impact_info}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-auto space-y-4">
            <button 
              onClick={() => onAddToCart(product)}
              className="w-full bg-primary text-white py-5 rounded-2xl font-bold hover:opacity-90 transition-opacity shadow-xl shadow-primary/20 flex items-center justify-center gap-2"
            >
              <ShoppingBag className="w-5 h-5" />
              {t('add_to_cart')}
            </button>
            <div className="flex items-center gap-4 p-4 bg-white rounded-2xl border border-black/5">
              <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center">
                <UserIcon className="w-5 h-5 text-gray-400" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{t('seller')}</p>
                <p className="text-sm font-bold text-gray-800">{product.seller_name}</p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
