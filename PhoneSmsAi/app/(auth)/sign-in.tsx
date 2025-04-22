const handleSignIn = async () => {
  setLoading(true);
  setError(null);

  try {
    console.log('Attempting sign in...');
    const { error } = await signIn(email, password);

    if (error) {
      console.error('Sign in failed:', error);
      setError(error);
      return;
    }

    console.log('Sign in completed successfully');
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'An error occurred';
    console.error('Sign in error:', errorMessage);
    setError(errorMessage);
  } finally {
    setLoading(false);
  }
};

export default function SignInScreen() {
  // ... existing component code
}
