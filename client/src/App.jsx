import React, { useState, useEffect, createContext, useContext, useCallback } from 'react';
import axios from 'axios'; // Импортируем Axios
import { User, PenTool, Layout, Moon, Sun, Filter, LogIn, LogOut, AlertCircle, CheckCircle, XCircle } from 'lucide-react';


const API_URL = 'http://localhost:3001'; 


const api = axios.create({
    baseURL: API_URL
});

const POST_TYPES = {
    Games: "primary",
    Sports: "secondary",
    Study: "accent",
    Life: "neutral",
    Other: "info"
};

const AVATARS = [
    "https://api.dicebear.com/7.x/avataaars/svg?seed=Felix",
    "https://api.dicebear.com/7.x/avataaars/svg?seed=Aneka",
    "https://api.dicebear.com/7.x/avataaars/svg?seed=Bob",
    "https://api.dicebear.com/7.x/avataaars/svg?seed=Mila",
    "https://api.dicebear.com/7.x/avataaars/svg?seed=Zoe",
    "https://api.dicebear.com/7.x/avataaars/svg?seed=Jack"
];



const AuthService = {
    login: async (loginData, passwordData) => {
        // Отправляем POST на http://localhost:3001/login
        const res = await api.post('/login', { login: loginData, password: passwordData });
        return res.data;
    },
    logout: async () => {
        await api.post('/logout');
    }
};

const AuthorService = {
    getList: async () => {
        const res = await api.get('/authors');
        return res.data;
    },
    create: async (data) => {
        const res = await api.post('/authors', data);
        return res.data;
    }
};

const PostService = {
    getList: async () => {
        const res = await api.get('/posts');
        return res.data;
    },
    create: async (data) => {
        const res = await api.post('/posts', data);
        return res.data;
    }
};



const ToastContext = createContext();
const ToastProvider = ({ children }) => {
    const [toasts, setToasts] = useState([]);
    const addToast = (message, type = 'info') => {
        const id = Date.now();
        setToasts(prev => [...prev, { id, message, type }]);
        setTimeout(() => removeToast(id), 3000);
    };
    const removeToast = (id) => setToasts(prev => prev.filter(t => t.id !== id));

    return (
        <ToastContext.Provider value={{ addToast }}>
            {children}
            <div className="toast toast-top toast-center z-50">
                {toasts.map(t => (
                    <div key={t.id} className={`alert alert-${t.type} shadow-lg`}>
                        {t.type === 'error' && <XCircle size={20}/>}
                        {t.type === 'success' && <CheckCircle size={20}/>}
                        {t.type === 'info' && <AlertCircle size={20}/>}
                        <span>{t.message}</span>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
};
const useToast = () => useContext(ToastContext);

const AuthContext = createContext();
const AuthProvider = ({ children }) => {
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [user, setUser] = useState(null);
    const { addToast } = useToast();

    useEffect(() => {
        const token = localStorage.getItem('authToken');
        if (token) {
            setIsLoggedIn(true);
            setUser({ name: 'admin' });
        }
    }, []);

    const login = async (loginData, passwordData) => {
        try {
            const response = await AuthService.login(loginData, passwordData);
            localStorage.setItem('authToken', response.token);
            setIsLoggedIn(true);
            setUser(response.user);
            addToast(`Вітаємо, ${response.user.name}!`, 'success');
            return true;
        } catch (e) {
            addToast(e.response?.data?.message || "Помилка входу", 'error');
            return false;
        }
    };

    const logout = async () => {
        try {
            await AuthService.logout();
            localStorage.removeItem('authToken');
            setIsLoggedIn(false);
            setUser(null);
            addToast('Ви вийшли з системи', 'info');
        } catch (e) { addToast('Помилка', 'error'); }
    };

    return (
        <AuthContext.Provider value={{ isLoggedIn, user, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
};
const useAuth = () => useContext(AuthContext);



const useAuthors = () => {
    const [authors, setAuthors] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const { addToast } = useToast();

    const fetchAuthors = useCallback(async () => {
        setIsLoading(true);
        try {
            const data = await AuthorService.getList();
            setAuthors(data);
        } catch (e) { addToast("Сервер недоступний (Authors)", 'error'); }
        finally { setIsLoading(false); }
    }, [addToast]);

    const createAuthor = async (data) => {
        setIsLoading(true);
        try {
            const newAuthor = await AuthorService.create(data);
            addToast("Автора створено", 'success');
            setAuthors(prev => [...prev, newAuthor]);
            return newAuthor;
        } catch (e) {
            addToast(e.response?.data?.message || "Помилка", 'error');
            return null;
        } finally { setIsLoading(false); }
    };
    return { authors, isLoading, fetchAuthors, createAuthor };
};

const usePosts = () => {
    const [posts, setPosts] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const { addToast } = useToast();

    const fetchPosts = useCallback(async () => {
        setIsLoading(true);
        try {
            const data = await PostService.getList();
            setPosts(data);
        } catch (e) { addToast("Сервер недоступний (Posts)", 'error'); }
        finally { setIsLoading(false); }
    }, [addToast]);

    const createPost = async (data) => {
        setIsLoading(true);
        try {
            await PostService.create(data);
            addToast("Пост опубліковано!", 'success');
            await fetchPosts(); // Оновлюємо список
            return true;
        } catch (e) {
            addToast("Помилка створення", 'error');
            return false;
        } finally { setIsLoading(false); }
    };
    return { posts, isLoading, fetchPosts, createPost };
};



const Header = ({ currentView, onChangeView, theme, toggleTheme }) => {
    const { isLoggedIn, logout } = useAuth();
    return (
        <div className="navbar bg-base-100 shadow-md rounded-box m-2 mb-6">
            <div className="flex-1">
                <a onClick={() => onChangeView('feed')} className="btn btn-ghost text-xl normal-case cursor-pointer gap-2">
                    <Layout size={24} /> MicroBlog
                </a>
            </div>
            <div className="flex-none gap-2">
                {isLoggedIn && (
                    <ul className="menu menu-horizontal px-1 hidden sm:flex">
                        <li><a onClick={() => onChangeView('createAuthor')}>+ Автор</a></li>
                        <li><a onClick={() => onChangeView('createPost')}>+ Пост</a></li>
                    </ul>
                )}
                <label className="swap swap-rotate btn btn-circle btn-ghost">
                    <input type="checkbox" checked={theme === 'night'} onChange={toggleTheme} />
                    <Sun className="swap-on w-6 h-6" /> <Moon className="swap-off w-6 h-6" />
                </label>
                {isLoggedIn ?
                    <button className="btn btn-ghost text-error" onClick={logout}><LogOut size={20} /></button> :
                    <button className="btn btn-ghost text-primary" onClick={() => onChangeView('login')}><LogIn size={20} /></button>
                }
            </div>
        </div>
    );
};

const PostCard = ({ post, author, onClickAuthor }) => {
    const colorType = POST_TYPES[post.type] || 'neutral';
    return (
        <div className={`card bg-base-100 shadow-xl border-l-4 border-${colorType} mb-4`}>
            <div className="card-body">
                <div className="flex justify-between">
                    <h2 className="card-title">{post.title}</h2>
                    <div className={`badge badge-${colorType} badge-outline`}>{post.type}</div>
                </div>
                <p className="whitespace-pre-wrap">{post.body}</p>
                <div className="card-actions justify-end mt-4 pt-4 border-t border-base-200">
                    <div className="flex items-center gap-3 cursor-pointer" onClick={() => onClickAuthor(author.id)}>
                        <div className="avatar"><div className="w-8 rounded-full"><img src={author?.avatar} /></div></div>
                        <span className="text-sm font-bold">{author?.name || 'Unknown'}</span>
                    </div>
                </div>
            </div>
        </div>
    );
};



const LoginView = ({ onSuccess }) => {
    const { login } = useAuth();
    const [l, setL] = useState('');
    const [p, setP] = useState('');
    return (
        <div className="hero min-h-[50vh] bg-base-200 rounded-box">
            <div className="hero-content flex-col">
                <h1 className="text-2xl font-bold">Вхід (admin / 123)</h1>
                <div className="card w-full max-w-sm shadow-2xl bg-base-100">
                    <form className="card-body" onSubmit={async(e)=>{e.preventDefault(); if(await login(l,p)) onSuccess();}}>
                        <input className="input input-bordered" placeholder="Login" value={l} onChange={e=>setL(e.target.value)}/>
                        <input className="input input-bordered" type="password" placeholder="Password" value={p} onChange={e=>setP(e.target.value)}/>
                        <button className="btn btn-primary mt-4">Увійти</button>
                    </form>
                </div>
            </div>
        </div>
    );
};

const CreateAuthorView = ({ onCreate }) => {
    const [name, setName] = useState('');
    const [av, setAv] = useState(AVATARS[0]);
    return (
        <div className="card bg-base-100 shadow-xl max-w-xl mx-auto p-4">
            <h2 className="text-xl font-bold mb-4">Створити автора</h2>
            <input className="input input-bordered mb-4" placeholder="Имя" value={name} onChange={e=>setName(e.target.value)}/>
            <div className="flex gap-2 overflow-x-auto mb-4 p-2">
                {AVATARS.map(a => <img key={a} src={a} className={`w-12 h-12 rounded cursor-pointer border-2 ${av===a?'border-primary':'border-transparent'}`} onClick={()=>setAv(a)}/>)}
            </div>
            <button className="btn btn-primary" onClick={()=>onCreate({name, avatar: av})}>Створити</button>
        </div>
    );
};

const CreatePostView = ({ authors, onCreate }) => {
    const [form, setForm] = useState({title:'', body:'', authorId: authors[0]?.id, type:'Life'});
    return (
        <div className="card bg-base-100 shadow-xl max-w-xl mx-auto p-4 gap-4">
            <h2 className="text-xl font-bold">Новий пост</h2>
            <select className="select select-bordered" value={form.authorId} onChange={e=>setForm({...form, authorId:e.target.value})}>
                {authors.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
            <input className="input input-bordered" placeholder="Заголовок" value={form.title} onChange={e=>setForm({...form, title:e.target.value})}/>
            <select className="select select-bordered" value={form.type} onChange={e=>setForm({...form, type:e.target.value})}>
                {Object.keys(POST_TYPES).map(t=><option key={t} value={t}>{t}</option>)}
            </select>
            <textarea className="textarea textarea-bordered" placeholder="Текст" value={form.body} onChange={e=>setForm({...form, body:e.target.value})}/>
            <button className="btn btn-primary" onClick={()=>onCreate(form)}>Опублікувати</button>
        </div>
    );
};

const MainContent = () => {
    const [view, setView] = useState('feed');
    const [viewData, setViewData] = useState(null);
    const [theme, setTheme] = useState('winter');

    const { isLoggedIn } = useAuth();
    const { authors, fetchAuthors, createAuthor } = useAuthors();
    const { posts, fetchPosts, createPost } = usePosts();

    useEffect(() => { fetchAuthors(); fetchPosts(); }, []);
    useEffect(() => { document.documentElement.setAttribute('data-theme', theme); }, [theme]);

    const navigate = (v, d) => {
        if((v==='createAuthor' || v==='createPost') && !isLoggedIn) return setView('login');
        setView(v); setViewData(d);
    }

    return (
        <div className="min-h-screen bg-base-200 p-4">
            <Header currentView={view} onChangeView={navigate} theme={theme} toggleTheme={()=>setTheme(t=>t==='winter'?'night':'winter')}/>
            {view === 'feed' && (
                <div className="max-w-2xl mx-auto">
                    {posts.map(p => <PostCard key={p.id} post={p} author={authors.find(a=>a.id==p.authorId)} onClickAuthor={(id)=>navigate('profile', id)}/>)}
                </div>
            )}
            {view === 'login' && <LoginView onSuccess={()=>navigate('feed')}/>}
            {view === 'createAuthor' && <CreateAuthorView onCreate={async(d)=>{if(await createAuthor(d)) navigate('feed')}}/>}
            {view === 'createPost' && <CreatePostView authors={authors} onCreate={async(d)=>{if(await createPost(d)) navigate('feed')}}/>}
            {view === 'profile' && <div className="text-center">Тут профиль автора ID: {viewData} (реализуйте по аналогии)</div>}
        </div>
    );
};

export default function App() {
    return <ToastProvider><AuthProvider><MainContent /></AuthProvider></ToastProvider>;
}