import { View } from 'react-native';
import { Button, Text, TextInput } from 'react-native-paper';
import { Formik } from 'formik';
import * as Yup from 'yup';
import { Link } from 'expo-router';

const LoginSchema = Yup.object().shape({
  email: Yup.string().email('Invalid email').required('Email is required'),
  password: Yup.string().required('Password is required'),
});

export default function Login() {
  const handleLogin = async (values: { email: string; password: string }) => {
    // TODO: Implement login logic with Supabase
    console.log('Login attempt:', values);
  };

  return (
    <View style={{ flex: 1, padding: 16, justifyContent: 'center' }}>
      <Text variant="headlineMedium" style={{ marginBottom: 24, textAlign: 'center' }}>
        Welcome Back
      </Text>

      <Formik
        initialValues={{ email: '', password: '' }}
        validationSchema={LoginSchema}
        onSubmit={handleLogin}
      >
        {({ handleChange, handleBlur, handleSubmit, values, errors, touched }) => (
          <View>
            <TextInput
              mode="outlined"
              label="Email"
              value={values.email}
              onChangeText={handleChange('email')}
              onBlur={handleBlur('email')}
              error={touched.email && !!errors.email}
              keyboardType="email-address"
              autoCapitalize="none"
              style={{ marginBottom: 8 }}
            />
            {touched.email && errors.email && (
              <Text style={{ color: 'red', marginBottom: 8 }}>{errors.email}</Text>
            )}

            <TextInput
              mode="outlined"
              label="Password"
              value={values.password}
              onChangeText={handleChange('password')}
              onBlur={handleBlur('password')}
              error={touched.password && !!errors.password}
              secureTextEntry
              style={{ marginBottom: 8 }}
            />
            {touched.password && errors.password && (
              <Text style={{ color: 'red', marginBottom: 8 }}>{errors.password}</Text>
            )}

            <Button mode="contained" onPress={() => handleSubmit()} style={{ marginTop: 16 }}>
              Login
            </Button>

            <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 16 }}>
              <Text>Don't have an account? </Text>
              <Link href="/register" asChild>
                <Text style={{ color: '#1a73e8' }}>Register</Text>
              </Link>
            </View>
          </View>
        )}
      </Formik>
    </View>
  );
} 