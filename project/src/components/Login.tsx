import React, { useState, useEffect } from 'react';
import { Building2, User, Lock, AlertCircle, Eye, EyeOff, ArrowLeft, HelpCircle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import ForgotPassword from './ForgotPassword';
import ResetPassword from './ResetPassword';

const roleMap = {
  admin: 'ADMIN',
  employee: 'EMPLOYEE',
  intern: 'INTERN',
  mentor: 'MENTOR',
  hod: 'HOD',
  ld_team: 'ADMIN',
};

interface User {
  empId: string;
  role: 'employee' | 'ld_team' | 'intern' | 'mentor' | 'hod';
  name: string;
  department: string;
}

interface LoginProps {
  onLogin: (userData: User) => void;
  onBack?: () => void;
}

const Login: React.FC<LoginProps> = ({ onLogin, onBack }) => {
  const { login, isLoading, error: authError } = useAuth();
  const [selectedRole, setSelectedRole] = useState<'admin' | 'employee' | 'intern' | 'mentor' | 'hod'>('employee');
  const [credentials, setCredentials] = useState({
    username: '',
    password: '',
  });
  const [localError, setLocalError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [resetToken, setResetToken] = useState<string | null>(null);

  // Check for reset token in URL
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');
    if (token) {
      setResetToken(token);
      setShowResetPassword(true);
    }
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setCredentials(prev => ({ ...prev, [name]: value }));
    setLocalError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');
    try {
      const response = await login({
        username: credentials.username,
        password: credentials.password,
      });

      console.log('Login response:', response);

      // Adjust access to match actual response shape: no .data, user and token top-level keys
      if (response && response.success && response.user) {
        const apiRole = response.user.role;
        console.log('API role:', apiRole);

        const mappedRole = Object.keys(roleMap).find(
          key => roleMap[key as keyof typeof roleMap] === apiRole
        ) as 'admin' | 'employee' | 'ld_team' | 'intern' | 'mentor' | 'hod' | undefined;

        console.log('Mapped role:', mappedRole);

        if (!mappedRole) {
          setLocalError(`Invalid user role received from server: ${apiRole || 'undefined'}`);
          return;
        }

        const userData: User = {
          empId: response.user.empId || response.user.username || '',
          role: mappedRole === 'admin' ? 'ld_team' : mappedRole as 'employee' | 'ld_team' | 'intern' | 'mentor' | 'hod',
          name: response.user.name,
          department: response.user.department || '',
        };

        console.log('User data for onLogin:', userData);
        
        // Store token in localStorage and pass user data to parent
        if (response.token) {
          localStorage.setItem('token', response.token);
          console.log('Token stored in localStorage');
        }
        
        onLogin(userData);
      } else {
        setLocalError(authError || 'Login failed. Check your credentials and try again.');
      }
    } catch (error: any) {
      console.error('Login error:', error.message, error.stack);
      setLocalError(error.message || 'An error occurred during login.');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-blue-700 flex items-center justify-center px-4">
      <div className="max-w-md w-full">
        {onBack && (
          <div className="mb-6">
            <button
              onClick={onBack}
              className="flex items-center space-x-2 text-blue-200 hover:text-white transition-colors duration-200"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Home</span>
            </button>
          </div>
        )}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center space-x-3 mb-4">
            <Building2 className="h-12 w-12 text-orange-400" />
            <div className="text-left">
              <h1 className="text-2xl font-bold text-white">IOCL Portal</h1>
              <p className="text-blue-200 text-sm">Intern Onboarding System</p>
            </div>
          </div>
          <p className="text-blue-200">Secure login with your assigned credentials</p>
        </div>

        <div className="bg-white rounded-lg shadow-xl p-8">
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Select Your Role
            </label>
            <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setSelectedRole('employee')}
                className={`flex-1 py-2 px-4 text-sm font-medium rounded-md transition-colors duration-200 ${
                  selectedRole === 'employee' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                Employee
              </button>
              <button
                type="button"
                onClick={() => setSelectedRole('admin')}
                className={`flex-1 py-2 px-4 text-sm font-medium rounded-md transition-colors duration-200 ${
                  selectedRole === 'admin' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                Admin
              </button>
              <button
                type="button"
                onClick={() => setSelectedRole('mentor')}
                className={`flex-1 py-2 px-4 text-sm font-medium rounded-md transition-colors duration-200 ${
                  selectedRole === 'mentor' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                Mentor
              </button>
              <button
                type="button"
                onClick={() => setSelectedRole('hod')}
                className={`flex-1 py-2 px-4 text-sm font-medium rounded-md transition-colors duration-200 ${
                  selectedRole === 'hod' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                HOD
              </button>
              <button
                type="button"
                onClick={() => setSelectedRole('intern')}
                className={`flex-1 py-2 px-4 text-sm font-medium rounded-md transition-colors duration-200 ${
                  selectedRole === 'intern' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                Intern
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                User ID
              </label>
              <div className="relative">
                <User className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  name="username"
                  value={credentials.username}
                  onChange={handleInputChange}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder={
                    selectedRole === 'employee' ? 'Enter Employee ID (e.g., EMP001)' :
                    selectedRole === 'admin' ? 'Enter Admin ID (e.g., IOCLAdmin)' :
                    selectedRole === 'mentor' ? 'Enter Mentor ID (e.g., MENTOR001)' :
                    selectedRole === 'hod' ? 'Enter HOD ID (e.g., IOCLHOD001)' :
                    'Enter Intern ID (e.g., IOCL-123456)'
                  }
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={credentials.password}
                  onChange={handleInputChange}
                  className="w-full pl-10 pr-10 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {(localError || authError) && (
              <div className="flex items-center space-x-2 text-red-600 bg-red-50 p-3 rounded-md">
                <AlertCircle className="h-4 w-4" />
                <span className="text-sm">{localError || authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className={`w-full py-3 px-4 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors duration-200 ${
                isLoading ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              {isLoading ? 'Signing in...' : 'Sign In'}
            </button>

            {/* Forgot Password Link */}
            <div className="text-center">
              <button
                type="button"
                onClick={() => setShowForgotPassword(true)}
                className="flex items-center justify-center space-x-2 text-blue-600 hover:text-blue-700 text-sm transition-colors duration-200 mx-auto"
              >
                <HelpCircle className="h-4 w-4" />
                <span>Forgot Password?</span>
              </button>
            </div>
          </form>

          <div className="mt-6 pt-6 border-t border-gray-200">
            <h4 className="text-sm font-medium text-gray-700 mb-3">Demo Credentials:</h4>
            <div className="space-y-3 text-xs text-gray-600">
              {selectedRole === 'employee' && (
                <div className="bg-gray-50 p-2 rounded">
                  <p><strong>Employee:</strong> EMP001 / password123</p>
                  <p><strong>Employee:</strong> EMP002 / password123</p>
                </div>
              )}
              {selectedRole === 'admin' && (
                <div className="bg-gray-50 p-2 rounded">
                  <p><strong>Admin:</strong> IOCLAdmin / admin123</p>
                  <p><strong>Admin:</strong> L&DAdmin / admin123</p>
                </div>
              )}
              {selectedRole === 'mentor' && (
                <div className="bg-gray-50 p-2 rounded">
                  <p><strong>Mentor:</strong> MENTOR001 / mentor123</p>
                  <p><strong>Mentor:</strong> MENTOR002 / mentor123</p>
                </div>
              )}
              {selectedRole === 'hod' && (
                <div className="bg-gray-50 p-2 rounded">
                  <p><strong>HOD:</strong> IOCLHOD001 / HOD@123</p>
                  <p><strong>HOD:</strong> IOCLHOD002 / HOD@123</p>
                  <p><strong>HOD:</strong> IOCLHOD003 / HOD@123</p>
                </div>
              )}
              {selectedRole === 'intern' && (
                <div className="bg-gray-50 p-2 rounded">
                  <p><strong>Intern:</strong> IOCL-123456 / intern123</p>
                  <p><strong>Intern:</strong> IOCL-123457 / intern123</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="text-center mt-8">
          <p className="text-blue-200 text-sm">© 2025 Indian Oil Corporation Limited. All rights reserved.</p>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgotPassword && (
        <ForgotPassword
          onBack={() => setShowForgotPassword(false)}
          onSuccess={() => setShowForgotPassword(false)}
        />
      )}

      {/* Reset Password Modal */}
      {showResetPassword && resetToken && (
        <ResetPassword
          token={resetToken}
          onBack={() => {
            setShowResetPassword(false);
            setResetToken(null);
            // Remove token from URL
            window.history.replaceState({}, document.title, window.location.pathname);
          }}
          onSuccess={() => {
            setShowResetPassword(false);
            setResetToken(null);
            // Remove token from URL
            window.history.replaceState({}, document.title, window.location.pathname);
          }}
        />
      )}
    </div>
  );
};

export default Login;
