import React, { useState } from "react";
import { useNavigate } from "react-router-dom"; // Import useNavigate for navigation
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function Login({ onSwitchToRegister }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const navigate = useNavigate(); // Initialize navigate

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      // POST to the FastAPI /login endpoint
      const response = await fetch("http://localhost:8000/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        // FastAPI expects "name" and "password" in the JSON body.
        body: JSON.stringify({ name: username, password: password }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "Login failed");
      }

      const data = await response.json();
      console.log("Login successful:", data);
      // Save token to localStorage
      localStorage.setItem("token", data.access_token);
      // Navigate to the home page
      navigate("/home");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <form className="p-6 md:p-8 w-full" onSubmit={handleSubmit}>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col items-center text-center">
          <h1 className="text-2xl font-bold">Welcome back</h1>
        </div>
        <div className="grid gap-2 text-left">
          <Label htmlFor="username">Username</Label>
          <Input
            id="username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </div>
        <div className="grid gap-2 text-left">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        {error && <div className="text-red-500 text-sm">{error}</div>}
        <Button type="submit" className="w-full">
          Login
        </Button>
      </div>
      <div className="text-center text-sm mt-6">
        Don&apos;t have an account?{" "}
        <a
          href="#"
          className="underline underline-offset-4"
          onClick={onSwitchToRegister}
        >
          Sign up
        </a>
      </div>
    </form>
  );
}

function Registration({ onSwitchToLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    try {
      // POST to the FastAPI /register endpoint
      const response = await fetch("http://localhost:8000/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        // Send { name, password } to the backend
        body: JSON.stringify({ name: username, password: password }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "Registration failed");
      }

      const data = await response.json();
      console.log("Registration successful:", data);
      setSuccess("Registration successful! You can now log in.");
      // Optionally, automatically switch to the login form:
      // onSwitchToLogin();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <form className="p-6 md:p-8 w-full" onSubmit={handleSubmit}>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col items-center text-center">
          <h1 className="text-2xl font-bold">Welcome to Avius</h1>
        </div>
        <div className="grid gap-2 text-left">
          <Label htmlFor="username">Username</Label>
          <Input
            id="username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </div>
        <div className="grid gap-2 text-left">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        {error && <div className="text-red-500 text-sm">{error}</div>}
        {success && <div className="text-green-500 text-sm">{success}</div>}
        <Button type="submit" className="w-full">
          Register
        </Button>
      </div>
      <div className="text-center text-sm mt-6">
        Already have an account?{" "}
        <a
          href="#"
          className="underline underline-offset-4"
          onClick={onSwitchToLogin}
        >
          Login
        </a>
      </div>
    </form>
  );
}

export default function LoginForm({ className, ...props }) {
  const [isLogin, setIsLogin] = useState(true);

  const handleSwitchToRegister = () => setIsLogin(false);
  const handleSwitchToLogin = () => setIsLogin(true);

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="overflow-hidden">
        <CardContent className="grid p-0 md:grid-cols-2">
          {/* Wrap the form content in a container with a fixed width */}
          <div className="flex items-center justify-center min-h-[400px] transition-all">
            <div className="w-[300px]">
              {isLogin ? (
                <Login onSwitchToRegister={handleSwitchToRegister} />
              ) : (
                <Registration onSwitchToLogin={handleSwitchToLogin} />
              )}
            </div>
          </div>
          <div className="relative hidden bg-muted md:block">
            {/* Light mode image */}
            <img
              src="/pr1.jpeg" // Use your light mode image here
              alt="Light Mode Image"
              className="absolute inset-0 h-full w-full object-cover block dark:hidden"
            />
            {/* Dark mode image */}
            <img
              src="/cr4.jpeg" // Use your dark mode image here
              alt="Dark Mode Image"
              className="absolute inset-0 h-full w-full object-cover hidden dark:block"
            />
          </div>
        </CardContent>
      </Card>
      <div className="text-balance text-center text-xs text-muted-foreground [&_a]:underline [&_a]:underline-offset-4 hover:[&_a]:text-primary">
        By clicking continue, you agree to our{" "}
        <a href="#">Terms of Service</a> and{" "}
        <a href="#">Privacy Policy</a>.
      </div>
    </div>
  );
}
