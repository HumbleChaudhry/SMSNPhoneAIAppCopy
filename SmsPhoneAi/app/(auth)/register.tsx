import { View } from 'react-native';
import { Button, Text, TextInput } from 'react-native-paper';
import { Formik } from 'formik';
import * as Yup from 'yup';
import { Link } from 'expo-router';

const RegisterSchema = Yup.object().shape({
  name: Yup.string().required('Name is required'),
  email: Yup.string().email('Invalid email').required('Email is required'),
  password: Yup.string()
    .min(8, 'Password must be at least 8 characters')
    .required('Password is required'),
  confirmPassword: Yup.string()
    .oneOf([Yup.ref('password')], 'Passwords must match')
    .required('Please confirm your password'),
});

export default function Register() {
  const handleRegister = async (values: {
    name: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) => {
    // TODO: Implement registration logic with Supabase
    console.log('Register attempt:', values);
  };

  return (
    <View style={{ flex: 1, padding: 16, justifyContent: 'center' }}>
      <Text variant="headlineMedium" style={{ marginBottom: 24, textAlign: 'center' }}>
        Create Account
      </Text>

      <Formik
        initialValues={{ name: '', email: '', password: '', confirmPassword: '' }}
        validationSchema={RegisterSchema}
        onSubmit={handleRegister}
      >
        {({ handleChange, handleBlur, handleSubmit, values, errors, touched }) => (
          <View>
            <TextInput
              mode="outlined"
              label="Name"
              value={values.name}
              onChangeText={handleChange('name')}
              onBlur={handleBlur('name')}
              error={touched.name && !!errors.name}
              style={{ marginBottom: 8 }}
            />
            {touched.name && errors.name && (
              <Text style={{ color: 'red', marginBottom: 8 }}>{errors.name}</Text>
            )}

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

            <TextInput
              mode="outlined"
              label="Confirm Password"
              value={values.confirmPassword}
              onChangeText={handleChange('confirmPassword')}
              onBlur={handleBlur('confirmPassword')}
              error={touched.confirmPassword && !!errors.confirmPassword}
              secureTextEntry
              style={{ marginBottom: 8 }}
            />
            {touched.confirmPassword && errors.confirmPassword && (
              <Text style={{ color: 'red', marginBottom: 8 }}>{errors.confirmPassword}</Text>
            )}

            <Button mode="contained" onPress={() => handleSubmit()} style={{ marginTop: 16 }}>
              Register
            </Button>

            <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 16 }}>
              <Text>Already have an account? </Text>
              <Link href="/login" asChild>
                <Text style={{ color: '#1a73e8' }}>Login</Text>
              </Link>
            </View>
          </View>
        )}
      </Formik>
    </View>
  );
} 