import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { useCartStore, CartItem } from '../store/cartStore';

const LOGO_URL = 'https://customer-assets.emergentagent.com/job_89fffe03-87f7-4ef3-bb11-85224bd3279f/artifacts/1pv933wr_Group%2024.jpeg';

export default function CartScreen() {
  const router = useRouter();
  const items = useCartStore((state) => state.items);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const clearCart = useCartStore((state) => state.clearCart);
  const loadCart = useCartStore((state) => state.loadCart);

  useEffect(() => {
    loadCart();
  }, []);

  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const handleWhatsAppCheckout = () => {
    if (items.length === 0) {
      Alert.alert('Carrinho Vazio', 'Adicione produtos ao carrinho para finalizar o pedido.');
      return;
    }

    let message = `Olá! Gostaria de fazer um pedido:\n\n`;
    
    items.forEach((item, index) => {
      message += `*${index + 1}. ${item.name}*\n`;
      message += `   Quantidade: ${item.quantity}\n`;
      message += `   Preço unitário: R$ ${item.price.toFixed(2).replace('.', ',')}\n`;
      if (item.size) message += `   Tamanho: ${item.size}\n`;
      if (item.color) message += `   Cor: ${item.color}\n`;
      message += `   Subtotal: R$ ${(item.price * item.quantity).toFixed(2).replace('.', ',')}\n\n`;
    });
    
    message += `\n*TOTAL: R$ ${total.toFixed(2).replace('.', ',')}*\n\n`;
    message += `Aguardo confirmação! Obrigado!`;
    
    const encodedMessage = encodeURIComponent(message);
    Linking.openURL(`https://wa.me/5551997487354?text=${encodedMessage}`);
  };

  const handleClearCart = () => {
    Alert.alert(
      'Limpar Carrinho',
      'Tem certeza que deseja remover todos os itens?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Limpar', style: 'destructive', onPress: clearCart },
      ]
    );
  };

  const handleRemoveItem = (item: CartItem) => {
    Alert.alert(
      'Remover Item',
      `Deseja remover "${item.name}" do carrinho?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Remover', style: 'destructive', onPress: () => removeItem(item.product_id, item.size, item.color) },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerButton}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Meu Carrinho</Text>
        {items.length > 0 ? (
          <TouchableOpacity onPress={handleClearCart} style={styles.headerButton}>
            <Ionicons name="trash-outline" size={24} color="#e94560" />
          </TouchableOpacity>
        ) : (
          <View style={styles.headerButton} />
        )}
      </View>

      {items.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="bag-outline" size={80} color="#444" />
          <Text style={styles.emptyText}>Seu carrinho está vazio</Text>
          <Text style={styles.emptySubtext}>Adicione produtos para continuar</Text>
          <TouchableOpacity style={styles.shopButton} onPress={() => router.push('/')}>
            <Text style={styles.shopButtonText}>Ver Produtos</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {items.map((item, index) => (
              <View key={`${item.product_id}-${item.size}-${item.color}-${index}`} style={styles.cartItem}>
                <View style={styles.itemImageContainer}>
                  {item.image ? (
                    <Image source={{ uri: item.image }} style={styles.itemImage} contentFit="cover" />
                  ) : (
                    <View style={styles.itemImagePlaceholder}>
                      <Ionicons name="image-outline" size={30} color="#444" />
                    </View>
                  )}
                </View>
                <View style={styles.itemDetails}>
                  <Text style={styles.itemName} numberOfLines={2}>{item.name}</Text>
                  <View style={styles.itemMeta}>
                    {item.size && <Text style={styles.itemMetaText}>Tam: {item.size}</Text>}
                    {item.color && <Text style={styles.itemMetaText}>Cor: {item.color}</Text>}
                  </View>
                  <Text style={styles.itemPrice}>R$ {item.price.toFixed(2).replace('.', ',')}</Text>
                </View>
                <View style={styles.itemActions}>
                  <TouchableOpacity
                    style={styles.removeButton}
                    onPress={() => handleRemoveItem(item)}
                  >
                    <Ionicons name="close" size={18} color="#e94560" />
                  </TouchableOpacity>
                  <View style={styles.quantityControl}>
                    <TouchableOpacity
                      style={styles.quantityBtn}
                      onPress={() => updateQuantity(item.product_id, item.size, item.color, item.quantity - 1)}
                    >
                      <Ionicons name="remove" size={16} color="#fff" />
                    </TouchableOpacity>
                    <Text style={styles.quantityText}>{item.quantity}</Text>
                    <TouchableOpacity
                      style={styles.quantityBtn}
                      onPress={() => updateQuantity(item.product_id, item.size, item.color, item.quantity + 1)}
                    >
                      <Ionicons name="add" size={16} color="#fff" />
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.itemSubtotal}>
                    R$ {(item.price * item.quantity).toFixed(2).replace('.', ',')}
                  </Text>
                </View>
              </View>
            ))}
            <View style={styles.spacer} />
          </ScrollView>

          {/* Bottom Summary */}
          <View style={styles.bottomSummary}>
            <Image 
              source={{ uri: LOGO_URL }} 
              style={styles.checkoutLogo}
              contentFit="contain"
            />
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Total ({items.length} {items.length === 1 ? 'item' : 'itens'})</Text>
              <Text style={styles.summaryTotal}>R$ {total.toFixed(2).replace('.', ',')}</Text>
            </View>
            <TouchableOpacity style={styles.checkoutButton} onPress={handleWhatsAppCheckout}>
              <Ionicons name="logo-whatsapp" size={24} color="#fff" />
              <Text style={styles.checkoutButtonText}>Finalizar pelo WhatsApp</Text>
            </TouchableOpacity>
            <Text style={styles.checkoutInfo}>Enviaremos seu pedido para o WhatsApp da loja</Text>
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 12,
    backgroundColor: '#1a1a2e',
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a4e',
  },
  headerButton: {
    padding: 8,
    width: 44,
  },
  headerTitle: {
    flex: 1,
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 20,
  },
  emptySubtext: {
    color: '#888',
    fontSize: 14,
    marginTop: 8,
  },
  shopButton: {
    marginTop: 30,
    paddingHorizontal: 40,
    paddingVertical: 14,
    backgroundColor: '#e94560',
    borderRadius: 12,
  },
  shopButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  cartItem: {
    flexDirection: 'row',
    backgroundColor: '#2a2a4e',
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
  },
  itemImageContainer: {
    width: 80,
    height: 80,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#1a1a2e',
  },
  itemImage: {
    width: '100%',
    height: '100%',
  },
  itemImagePlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemDetails: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  itemName: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  itemMeta: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 4,
  },
  itemMetaText: {
    color: '#888',
    fontSize: 12,
  },
  itemPrice: {
    color: '#e94560',
    fontSize: 14,
    fontWeight: 'bold',
  },
  itemActions: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  removeButton: {
    padding: 4,
  },
  quantityControl: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a2e',
    borderRadius: 8,
    padding: 4,
  },
  quantityBtn: {
    width: 28,
    height: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantityText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
    marginHorizontal: 8,
    minWidth: 20,
    textAlign: 'center',
  },
  itemSubtotal: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  spacer: {
    height: 20,
  },
  bottomSummary: {
    padding: 20,
    paddingBottom: 30,
    backgroundColor: '#2a2a4e',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    alignItems: 'center',
  },
  checkoutLogo: {
    width: 120,
    height: 60,
    marginBottom: 16,
  },
  summaryRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  summaryLabel: {
    color: '#888',
    fontSize: 16,
  },
  summaryTotal: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  checkoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#25D366',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 12,
  },
  checkoutButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  checkoutInfo: {
    color: '#888',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 12,
  },
});
